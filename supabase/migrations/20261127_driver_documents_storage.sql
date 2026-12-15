-- =========================================================================
-- SALKE LOJİSTİK - EVRAK & ÖZEL STORAGE GÜNCELLEMESİ (PostgreSQL)
-- =========================================================================

-- 1. shipments tablosuna evraklar kolonunu ekle (JSONB)
ALTER TABLE public.shipments ADD COLUMN IF NOT EXISTS evraklar JSONB DEFAULT '[]'::jsonb;

-- 2. Evraklar için ÖZEL (private) Storage Bucket oluştur (10MB dosya limiti)
-- Erişim yalnızca oturum doğrulamalı /api/documents sunucu ucu (service_role) üzerinden yapılır.
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
    'driver-documents',
    'driver-documents',
    false,
    10485760, -- 10MB
    ARRAY['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
)
ON CONFLICT (id) DO UPDATE SET public = false;

-- 3. Eski herkese açık Storage erişim politikalarını temizle
DROP POLICY IF EXISTS "Public Select driver-documents" ON storage.objects;
DROP POLICY IF EXISTS "Public Insert driver-documents" ON storage.objects;
DROP POLICY IF EXISTS "Public Update driver-documents" ON storage.objects;
DROP POLICY IF EXISTS "Public Delete driver-documents" ON storage.objects;
