-- =========================================================================
-- SALKE LOJİSTİK - SUPABASE TAM VERİTABANI ŞEMASI (PostgreSQL)
-- =========================================================================

CREATE TABLE IF NOT EXISTS public.shipments (
    id TEXT PRIMARY KEY,
    ay INTEGER DEFAULT 1,
    tarih DATE NOT NULL DEFAULT CURRENT_DATE,
    personel TEXT NOT NULL,
    firma_ismi TEXT NOT NULL,
    alinan_il TEXT DEFAULT 'İSTANBUL(AVR)',
    alinan_ilce TEXT DEFAULT '',
    teslim_il TEXT DEFAULT 'İSTANBUL(AVR)',
    teslim_ilce TEXT DEFAULT '',
    yuk_tipi TEXT DEFAULT 'KOMPLE',
    arac_tipi TEXT DEFAULT 'TIR',
    plaka TEXT DEFAULT '',
    surucu TEXT DEFAULT '',
    tel TEXT DEFAULT '',
    tedarikci TEXT DEFAULT '',
    irs_fatura_detay TEXT DEFAULT '',
    alis NUMERIC(12,2) DEFAULT 0.00,
    satis NUMERIC(12,2) DEFAULT 0.00,
    kar NUMERIC(12,2) DEFAULT 0.00,
    oran NUMERIC(8,4) DEFAULT 0.0000,
    arac_durumu TEXT DEFAULT 'FATURA KESİLEBİLİR',
    komisyonlar JSONB DEFAULT '{"ali":0,"senol":0,"berat":0,"cuneyt":0,"betul":0,"ayten":0,"gokhan":0,"murat":0}'::jsonb,
    evraklar JSONB DEFAULT '[]'::jsonb,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.shipments ADD COLUMN IF NOT EXISTS evraklar JSONB DEFAULT '[]'::jsonb;

CREATE INDEX IF NOT EXISTS idx_shipments_tarih ON public.shipments (tarih DESC);
CREATE INDEX IF NOT EXISTS idx_shipments_ay ON public.shipments (ay);
CREATE INDEX IF NOT EXISTS idx_shipments_personel ON public.shipments (personel);
CREATE INDEX IF NOT EXISTS idx_shipments_firma ON public.shipments (firma_ismi);
CREATE INDEX IF NOT EXISTS idx_shipments_durum ON public.shipments (arac_durumu);
CREATE INDEX IF NOT EXISTS idx_shipments_plaka ON public.shipments (plaka);
CREATE INDEX IF NOT EXISTS idx_shipments_has_evraklar ON public.shipments (plaka) WHERE evraklar IS NOT NULL AND evraklar <> '[]'::jsonb;

-- Yalnızca sunucu tarafı service_role erişimine izin ver (anon / tarayıcı erişimi kapalı)
ALTER TABLE public.shipments ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow all operations for anon" ON public.shipments;
REVOKE ALL ON TABLE public.shipments FROM anon, authenticated;
GRANT ALL ON TABLE public.shipments TO service_role;

-- Sevkiyat CRM tablosu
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

-- Plaka bazlı bağımsız evrak tablosu (Google Sheets satır kaymalarından etkilenmez)
CREATE TABLE IF NOT EXISTS public.plate_documents (
    normalized_plate TEXT PRIMARY KEY,
    plaka TEXT NOT NULL DEFAULT '',
    documents JSONB NOT NULL DEFAULT '[]'::jsonb,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.plate_documents ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.plate_documents FROM anon, authenticated;
GRANT ALL ON TABLE public.plate_documents TO service_role;

-- Şoför evrakları için ÖZEL (private) Storage Bucket
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
    'driver-documents',
    'driver-documents',
    false,
    10485760,
    ARRAY['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
)
ON CONFLICT (id) DO UPDATE SET public = false;

DROP POLICY IF EXISTS "Public Select driver-documents" ON storage.objects;
DROP POLICY IF EXISTS "Public Insert driver-documents" ON storage.objects;
DROP POLICY IF EXISTS "Public Update driver-documents" ON storage.objects;
DROP POLICY IF EXISTS "Public Delete driver-documents" ON storage.objects;
