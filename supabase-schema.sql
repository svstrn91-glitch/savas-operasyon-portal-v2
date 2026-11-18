-- =========================================================================
-- SALKE LOJİSTİK - SUPABASE VERİTABANI ŞEMASI (PostgreSQL)
-- =========================================================================
-- Bu SQL kodunu Supabase Dashboard > SQL Editor sekmesine yapıştırıp
-- "RUN" butonuna basarak tüm izinleri ve tabloları tek seferde kurabilirsiniz.
-- =========================================================================

-- 1. SEVKİYATLAR TABLOSU (shipments)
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
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. HIZLI ARAMA VE FİLTRELEME İNDEKSLEMESİ
CREATE INDEX IF NOT EXISTS idx_shipments_tarih ON public.shipments (tarih DESC);
CREATE INDEX IF NOT EXISTS idx_shipments_personel ON public.shipments (personel);
CREATE INDEX IF NOT EXISTS idx_shipments_firma ON public.shipments (firma_ismi);
CREATE INDEX IF NOT EXISTS idx_shipments_durum ON public.shipments (arac_durumu);
CREATE INDEX IF NOT EXISTS idx_shipments_plaka ON public.shipments (plaka);

-- 3. KULLANICILAR VE YETKİLER TABLOSU (users)
CREATE TABLE IF NOT EXISTS public.users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    username TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    full_name TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'operator' CHECK (role IN ('admin', 'operator')),
    phone TEXT DEFAULT '',
    avatar_color TEXT DEFAULT '#3B82F6',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. VARSAYILAN KULLANICILARI EKLEME
INSERT INTO public.users (username, password_hash, full_name, role, avatar_color)
VALUES
    ('savas', 'salke2026*', 'Savaş (Yönetici)', 'admin', '#2563EB'),
    ('bucak', 'salke2026*', 'Bucak', 'operator', '#059669'),
    ('mustafa', 'salke2026*', 'Mustafa', 'operator', '#D97706'),
    ('berkay', 'salke2026*', 'Berkay', 'operator', '#DC2626'),
    ('hasan', 'salke2026*', 'Hasan', 'operator', '#7C3AED'),
    ('gamze', 'salke2026*', 'Gamze', 'operator', '#DB2777'),
    ('ozgur', 'salke2026*', 'Özgür', 'operator', '#4B5563'),
    ('ayten', 'salke2026*', 'Ayten', 'operator', '#0891B2'),
    ('senol', 'salke2026*', 'Şenol', 'operator', '#4F46E5'),
    ('omer', 'salke2026*', 'Ömer', 'operator', '#16A34A')
ON CONFLICT (username) DO NOTHING;

-- 5. GÜNCELLEME TETİKLEYİCİSİ
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

DROP TRIGGER IF EXISTS update_shipments_updated_at ON public.shipments;
CREATE TRIGGER update_shipments_updated_at
    BEFORE UPDATE ON public.shipments
    FOR EACH ROW
    EXECUTE PROCEDURE update_updated_at_column();

-- =========================================================================
-- 6. İZİNLERİN VERİLMESİ (PERMISSION DENIED HATASINI ÇÖZEN KISIM)
-- =========================================================================
-- RLS kısıtlamalarını devre dışı bırakıp API yetkilerini tam açıyoruz:
ALTER TABLE public.shipments DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.users DISABLE ROW LEVEL SECURITY;

GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
GRANT ALL ON TABLE public.shipments TO anon, authenticated, service_role;
GRANT ALL ON TABLE public.users TO anon, authenticated, service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO anon, authenticated, service_role;

ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO anon, authenticated, service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON SEQUENCES TO anon, authenticated, service_role;
