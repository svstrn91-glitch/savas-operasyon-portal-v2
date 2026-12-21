-- Dedicated plate-keyed documents table so Google Sheets row shifts never mix documents across plates
-- and document uploads/deletes never compete for write locks on public.shipments.

CREATE TABLE IF NOT EXISTS public.plate_documents (
    normalized_plate TEXT PRIMARY KEY,
    plaka TEXT NOT NULL DEFAULT '',
    documents JSONB NOT NULL DEFAULT '[]'::jsonb,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.plate_documents ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.plate_documents FROM anon, authenticated;
GRANT ALL ON TABLE public.plate_documents TO service_role;

-- Backfill every existing document under its true plate (doc.plaka -> Storage folder fallback)
WITH extracted AS (
  SELECT
    COALESCE(
      NULLIF(regexp_replace(upper(trim(coalesce(doc->>'plaka', ''))), '[^A-Z0-9ÇĞİÖŞÜ]', '', 'g'), ''),
      NULLIF(regexp_replace(upper(trim(coalesce(substring(doc->>'file_url' FROM 'path=([^%&/]+)(?:%2F|/)'), ''))), '[^A-Z0-9ÇĞİÖŞÜ]', '', 'g'), ''),
      NULLIF(regexp_replace(upper(trim(coalesce(substring(doc->>'file_url' FROM 'driver-documents/([^/]+)/'), ''))), '[^A-Z0-9ÇĞİÖŞÜ]', '', 'g'), '')
    ) AS norm_plate,
    NULLIF(trim(coalesce(doc->>'plaka', '')), '') AS display_plaka,
    doc->>'id' AS doc_id,
    coalesce(doc->>'uploaded_at', '') AS uploaded_at,
    doc
  FROM public.shipments s,
       LATERAL jsonb_array_elements(s.evraklar) AS doc
  WHERE s.evraklar IS NOT NULL
    AND jsonb_typeof(s.evraklar) = 'array'
    AND jsonb_array_length(s.evraklar) > 0
),
deduped AS (
  SELECT DISTINCT ON (norm_plate, doc_id)
    norm_plate,
    display_plaka,
    doc,
    uploaded_at
  FROM extracted
  WHERE norm_plate IS NOT NULL AND norm_plate <> '' AND doc_id IS NOT NULL
  ORDER BY norm_plate, doc_id, uploaded_at DESC
)
INSERT INTO public.plate_documents (normalized_plate, plaka, documents, updated_at)
SELECT
  norm_plate,
  COALESCE(MAX(display_plaka), norm_plate) AS plaka,
  jsonb_agg(doc ORDER BY uploaded_at DESC) AS documents,
  NOW()
FROM deduped
GROUP BY norm_plate
ON CONFLICT (normalized_plate) DO UPDATE
  SET plaka = EXCLUDED.plaka,
      documents = EXCLUDED.documents,
      updated_at = NOW();
