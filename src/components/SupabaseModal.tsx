'use client';

import React, { useState, useEffect } from 'react';
import {
  X,
  Database,
  CheckCircle2,
  AlertCircle,
  Copy,
  UploadCloud,
  ExternalLink,
  ShieldCheck,
  Server,
  Zap,
} from 'lucide-react';
import { getSupabaseCredentials, resetSupabaseClient } from '@/lib/supabase';

interface SupabaseModalProps {
  isOpen: boolean;
  onClose: () => void;
  isSupabaseConnected: boolean;
  onConnectionSuccess: () => void;
}

export default function SupabaseModal({
  isOpen,
  onClose,
  isSupabaseConnected,
  onConnectionSuccess,
}: SupabaseModalProps) {
  const [url, setUrl] = useState('');
  const [key, setKey] = useState('');
  const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error' | 'info'; text: string } | null>(null);
  const [isTesting, setIsTesting] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [importProgress, setImportProgress] = useState<number | null>(null);

  useEffect(() => {
    if (isOpen) {
      const creds = getSupabaseCredentials();
      setUrl(creds.url);
      setKey(creds.key);
      setStatusMessage(null);
    }
  }, [isOpen]);

  const handleSaveAndTest = async () => {
    if (!url.trim() || !key.trim()) {
      setStatusMessage({ type: 'error', text: 'Lütfen Supabase URL ve Anon Key giriniz.' });
      return;
    }

    try {
      setIsTesting(true);
      setStatusMessage({ type: 'info', text: 'Supabase bağlantısı test ediliyor...' });

      // Save to localStorage
      localStorage.setItem('salke_supabase_url', url.trim());
      localStorage.setItem('salke_supabase_key', key.trim());
      resetSupabaseClient();

      // Test query
      const { createClient } = await import('@supabase/supabase-js');
      const testClient = createClient(url.trim(), key.trim());
      const { data, error } = await testClient.from('shipments').select('id').limit(1);

      if (error) {
        if (error.code === '42P01') {
          setStatusMessage({
            type: 'error',
            text: 'Supabase bağlandı ancak "shipments" tablosu bulunamadı! Lütfen aşağıdaki SQL şemasını Supabase SQL Editor\'de çalıştırın.',
          });
        } else {
          setStatusMessage({ type: 'error', text: `Bağlantı hatası: ${error.message}` });
        }
      } else {
        setStatusMessage({
          type: 'success',
          text: `Harika! Supabase veritabanına başarıyla bağlandı. Tablolar hazır.`,
        });
        onConnectionSuccess();
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Bağlantı başarısız.';
      setStatusMessage({ type: 'error', text: msg });
    } finally {
      setIsTesting(false);
    }
  };

  const handleCopySql = () => {
    const sql = `-- =========================================================================
-- SALKE LOJİSTİK - SUPABASE VERİTABANI ŞEMASI (PostgreSQL)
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
CREATE INDEX IF NOT EXISTS idx_shipments_personel ON public.shipments (personel);
CREATE INDEX IF NOT EXISTS idx_shipments_firma ON public.shipments (firma_ismi);
CREATE INDEX IF NOT EXISTS idx_shipments_durum ON public.shipments (arac_durumu);

ALTER TABLE public.shipments ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow all operations for anon" ON public.shipments;
REVOKE ALL ON TABLE public.shipments FROM anon, authenticated;
GRANT ALL ON TABLE public.shipments TO service_role;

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

-- Storage Bucket (Özel / Private - Yalnızca sunucu /api/documents üzerinden erişilir)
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
`;
    navigator.clipboard.writeText(sql);
    alert('Supabase SQL Şeması panoya kopyalandı! Supabase panelinde SQL Editor sekmesine yapıştırıp "RUN" diyebilirsiniz.');
  };

  const handleCopyStorageSql = () => {
    const sql = `-- =========================================================================
-- SALKE LOJİSTİK - EVRAKLAR & BULUT DEPOLAMA GÜNCELLEMESİ (SQL)
-- =========================================================================
ALTER TABLE public.shipments ADD COLUMN IF NOT EXISTS evraklar JSONB DEFAULT '[]'::jsonb;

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
`;
    navigator.clipboard.writeText(sql);
    alert('Evrak & Bulut Depolama SQL güncellemesi panoya kopyalandı! Supabase panelinde SQL Editor sekmesine yapıştırıp "RUN" butonuna basınız.');
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden animate-fadeIn transition-colors">
        {/* Başlık */}
        <div className="p-4 sm:p-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50/50 dark:bg-slate-800/40">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shadow-md shadow-emerald-500/20">
              <Database className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Supabase Veritabanı & Canlı Senkronizasyon
                </h3>
                <span
                  className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                    isSupabaseConnected
                      ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300'
                      : 'bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300'
                  }`}
                >
                  {isSupabaseConnected ? 'Canlı Bağlı' : 'Yerel Mod'}
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Ömür boyu %100 Ücretsiz PostgreSQL bulut veritabanı bağlantısı
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* İçerik */}
        <div className="p-5 space-y-4 max-h-[75vh] overflow-y-auto text-xs sm:text-sm">
          {/* Durum Bildirimi */}
          {statusMessage && (
            <div
              className={`p-3 rounded-xl border flex items-start space-x-2 ${
                statusMessage.type === 'success'
                  ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
                  : statusMessage.type === 'error'
                  ? 'bg-rose-50 dark:bg-rose-950/30 border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200'
                  : 'bg-blue-50 dark:bg-blue-950/30 border-blue-200 dark:border-blue-800 text-blue-800 dark:text-blue-200'
              }`}
            >
              {statusMessage.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 text-rose-600 mt-0.5 shrink-0" />
              )}
              <p className="text-xs leading-relaxed">{statusMessage.text}</p>
            </div>
          )}

          {/* Adım Adım Rehber */}
          <div className="p-3.5 bg-blue-50/50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-900/40 rounded-xl space-y-2">
            <span className="font-bold text-blue-900 dark:text-blue-300 flex items-center">
              <Zap className="w-3.5 h-3.5 mr-1 text-blue-600" /> 2 Dakikada Ücretsiz Supabase Kurulumu:
            </span>
            <ol className="list-decimal list-inside text-xs text-slate-600 dark:text-slate-300 space-y-1">
              <li>
                <a
                  href="https://supabase.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-blue-600 dark:text-blue-400 font-semibold underline inline-flex items-center"
                >
                  supabase.com <ExternalLink className="w-3 h-3 ml-0.5 inline" />
                </a>{' '}
                adresine gidip ücretsiz hesap açın ve yeni bir proje oluşturun (örn: <code>salke-db</code>).
              </li>
              <li>
                Sol menüdeki <strong>SQL Editor</strong> sekmesini açın ve aşağıdaki <strong>&quot;SQL Şemasını Kopyala&quot;</strong> butonuna basıp yapıştırarak <strong>RUN</strong> deyin.
              </li>
              <li>
                Sol alttaki <strong>Project Settings &gt; API</strong> sekmesine gidin. Oradaki <strong>Project URL</strong> ve <strong>anon public key</strong> değerlerini aşağıdaki kutulara yapıştırıp <strong>Kaydet & Test Et</strong> deyin!
              </li>
              <li>
                CRM güvenliği ve kalıcı kayıtlar için Vercel ortam değişkenlerine <code>SUPABASE_SERVICE_ROLE_KEY</code> ve en az 32 karakterlik <code>SESSION_SECRET</code> ekleyin. Servis anahtarını bu ekrana veya <code>NEXT_PUBLIC_</code> değişkenine koymayın.
              </li>
            </ol>
          </div>

          {/* SQL Şema Kopyalama Butonu */}
          <div className="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-200 dark:border-slate-700">
            <div>
              <span className="font-semibold text-slate-800 dark:text-slate-200 block text-xs">
                Otomatik PostgreSQL Şeması (Tablolar ve İndeksler)
              </span>
              <p className="text-[11px] text-slate-500">
                Sevkiyatlar, kullanıcılar ve güvenlik kurallarını tek tıkla kurun
              </p>
            </div>
            <button
              onClick={handleCopySql}
              className="inline-flex items-center space-x-1 px-3 py-1.5 text-xs font-semibold rounded-lg bg-slate-800 dark:bg-slate-700 text-white hover:bg-slate-700 dark:hover:bg-slate-600 shadow-sm transition-colors cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5" />
              <span>SQL&apos;i Kopyala</span>
            </button>
          </div>

          {/* Evrak & Bulut Depolama Güncellemesi Butonu */}
          <div className="flex items-center justify-between p-3 bg-gradient-to-r from-sky-500/10 via-indigo-500/5 to-transparent rounded-xl border border-sky-500/20">
            <div>
              <span className="font-bold text-sky-900 dark:text-sky-200 block text-xs flex items-center gap-1.5">
                <span>☁️ Evrak & Bulut Depolama Güncellemesi (SQL)</span>
                <span className="text-[9px] font-bold px-1.5 py-0.2 rounded-full bg-sky-500/20 text-sky-600 dark:text-sky-300">
                  Önemli
                </span>
              </span>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                Evrakları Supabase Storage bulutunda tutup tüm cihazlardan erişmek için tek tıkla güncelleyin
              </p>
            </div>
            <button
              onClick={handleCopyStorageSql}
              className="inline-flex items-center space-x-1 px-3 py-1.5 text-xs font-semibold rounded-lg bg-sky-600 hover:bg-sky-500 text-white shadow-sm transition-colors cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5" />
              <span>Evrak SQL Kopyala</span>
            </button>
          </div>

          {/* Form Alanları */}
          <div className="space-y-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Supabase Project URL
              </label>
              <input
                type="text"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://xyzabcdefg.supabase.co"
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Supabase Anon Public API Key
              </label>
              <input
                type="password"
                value={key}
                onChange={(e) => setKey(e.target.value)}
                placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white font-mono"
              />
            </div>
          </div>
        </div>

        {/* Alt Aksiyon Butonları */}
        <div className="p-4 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 bg-slate-50/50 dark:bg-slate-800/40">
          <p className="text-[11px] text-slate-500">
            {isSupabaseConnected ? '✅ Canlı veritabanı aktif.' : 'ℹ️ Şu an yerel Excel verisiyle çalışıyor.'}
          </p>

          <div className="flex items-center space-x-2">
            <button
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50"
            >
              Kapat
            </button>

            <button
              onClick={handleSaveAndTest}
              disabled={isTesting}
              className="px-5 py-2 text-xs font-semibold rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white shadow-md shadow-emerald-600/20 disabled:opacity-50 transition-all flex items-center space-x-1.5"
            >
              <Server className="w-3.5 h-3.5" />
              <span>{isTesting ? 'Test Ediliyor...' : 'Kaydet & Bağlantıyı Test Et'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
