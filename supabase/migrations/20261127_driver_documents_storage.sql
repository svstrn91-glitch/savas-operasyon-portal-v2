-- =========================================================================
-- SALKE LOJİSTİK - EVRAK & STORAGE GÜNCELLEMESİ (PostgreSQL)
-- =========================================================================

-- 1. shipments tablosuna evraklar kolonunu ekle (JSONB)
ALTER TABLE public.shipments ADD COLUMN IF NOT EXISTS evraklar JSONB DEFAULT '[]'::jsonb;

-- 2. Evraklar için Storage Bucket oluştur (10MB dosya limiti, herkese açık okuma)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
    'driver-documents',
    'driver-documents',
    true,
    10485760, -- 10MB
    ARRAY['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
)
ON CONFLICT (id) DO UPDATE SET public = true;

-- 3. Storage Güvenlik ve Erişim Politikaları (RLS)
DROP POLICY IF EXISTS "Public Select driver-documents" ON storage.objects;
DROP POLICY IF EXISTS "Public Insert driver-documents" ON storage.objects;
DROP POLICY IF EXISTS "Public Update driver-documents" ON storage.objects;
DROP POLICY IF EXISTS "Public Delete driver-documents" ON storage.objects;

-- Herkes evrakları görüntüleyebilsin (CDN / Public Read)
CREATE POLICY "Public Select driver-documents"
ON storage.objects FOR SELECT
USING (bucket_id = 'driver-documents');

-- Yetkili/anonim kullanıcılar evrak yükleyebilsin
CREATE POLICY "Public Insert driver-documents"
ON storage.objects FOR INSERT
WITH CHECK (bucket_id = 'driver-documents');

-- Evrak güncelleyebilsin
CREATE POLICY "Public Update driver-documents"
ON storage.objects FOR UPDATE
USING (bucket_id = 'driver-documents');

-- Evrak silebilsin
CREATE POLICY "Public Delete driver-documents"
ON storage.objects FOR DELETE
USING (bucket_id = 'driver-documents');
