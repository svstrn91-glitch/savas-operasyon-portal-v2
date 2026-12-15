-- =========================================================================
-- SALKE LOJİSTİK - FAZ 1 GÜVENLİK SERTLEŞTİRME MİGRASYONU (PostgreSQL)
-- =========================================================================
-- Bu SQL'i Supabase Dashboard > SQL Editor üzerinde çalıştırın:
-- 1. `shipments` ve `shipment_crm` tablolarını anonim (tarayıcı) erişimine kapatır.
-- 2. Yalnızca sunucu tarafı `service_role` erişimine izin verir.
-- 3. `driver-documents` bucket'ını özel (private) yapar ve herkese açık
--    Storage RLS politikalarını kaldırır.
-- =========================================================================

-- 1. public.shipments tablosunu anonim erişime kapat
ALTER TABLE public.shipments ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow all operations for anon" ON public.shipments;
REVOKE ALL ON TABLE public.shipments FROM anon, authenticated;
GRANT ALL ON TABLE public.shipments TO service_role;

-- 2. public.shipment_crm tablosunu oluştur (yoksa) ve anonim erişime kapat
CREATE TABLE IF NOT EXISTS public.shipment_crm (
    shipment_id TEXT PRIMARY KEY REFERENCES public.shipments(id) ON DELETE CASCADE,
    stage TEXT NOT NULL DEFAULT 'new',
    notes JSONB NOT NULL DEFAULT '[]'::jsonb,
    tasks JSONB NOT NULL DEFAULT '[]'::jsonb,
    activity JSONB NOT NULL DEFAULT '[]'::jsonb,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
ALTER TABLE public.shipment_crm ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow all operations for anon on shipment_crm" ON public.shipment_crm;
REVOKE ALL ON TABLE public.shipment_crm FROM anon, authenticated;
GRANT ALL ON TABLE public.shipment_crm TO service_role;

-- 3. Şoför evrakları bucket'ını özel (private) yap ve anonim Storage kurallarını kaldır
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
    'driver-documents',
    'driver-documents',
    false,
    10485760, -- 10MB
    ARRAY['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
)
ON CONFLICT (id) DO UPDATE
SET public = false,
    file_size_limit = 10485760,
    allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];

DROP POLICY IF EXISTS "Public Select driver-documents" ON storage.objects;
DROP POLICY IF EXISTS "Public Insert driver-documents" ON storage.objects;
DROP POLICY IF EXISTS "Public Update driver-documents" ON storage.objects;
DROP POLICY IF EXISTS "Public Delete driver-documents" ON storage.objects;
