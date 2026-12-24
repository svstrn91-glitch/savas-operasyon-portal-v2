'use client';

import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  Copy,
  Check,
  Zap,
  ShieldCheck,
  Code2,
  Play,
  Sparkles,
} from 'lucide-react';

interface SyncWebhookModalProps {
  isOpen: boolean;
  onClose: () => void;
  lastSyncTime?: string | null;
  onSyncCompleted?: () => void;
  isSyncing?: boolean;
}

export default function SyncWebhookModal({
  isOpen,
  onClose,
  lastSyncTime,
  onSyncCompleted,
  isSyncing = false,
}: SyncWebhookModalProps) {
  const [copiedScript, setCopiedScript] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [testStatus, setTestStatus] = useState<string | null>(null);
  const [isTesting, setIsTesting] = useState(false);
  const pollIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const pollTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const stopPolling = () => {
    if (pollIntervalRef.current) {
      clearInterval(pollIntervalRef.current);
      pollIntervalRef.current = null;
    }
    if (pollTimeoutRef.current) {
      clearTimeout(pollTimeoutRef.current);
      pollTimeoutRef.current = null;
    }
  };

  useEffect(() => {
    if (!isOpen) {
      stopPolling();
    }
    return () => {
      stopPolling();
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const origin =
    typeof window !== 'undefined' && window.location.origin
      ? window.location.origin
      : 'https://savas-operasyon-portal-v2.vercel.app';
  const webhookUrl = `${origin}/api/webhook/sheets`;

  const appsScriptCode = `/**
 * SALKE LOJİSTİK - GERÇEK ZAMANLI E-TABLO SENKRONİZASYON TETİKLEYİCİSİ
 * Gizli anahtarı Apps Script Proje Ayarları > Komut Dosyası Özellikleri bölümüne
 * "SHEETS_WEBHOOK_SECRET" adıyla ekleyin (Vercel'deki değerle aynı olmalıdır).
 */

var WEBHOOK_URL = "${webhookUrl}";

function onSpreadsheetChange(e) {
  var secret = PropertiesService.getScriptProperties().getProperty("SHEETS_WEBHOOK_SECRET");
  if (!secret) {
    Logger.log("SHEETS_WEBHOOK_SECRET tanımlı değil!");
    return;
  }

  var cache = CacheService.getScriptCache();
  if (cache.get("salke_sync_lock")) {
    return;
  }
  cache.put("salke_sync_lock", "1", 300);

  Utilities.sleep(2000);

  try {
    var options = {
      method: "post",
      contentType: "application/json",
      headers: {
        "x-webhook-secret": secret
      },
      payload: JSON.stringify({
        source: "google_sheets_trigger",
        timestamp: new Date().toISOString()
      }),
      muteHttpExceptions: true
    };
    var response = UrlFetchApp.fetch(WEBHOOK_URL, options);
    Logger.log("Salke Webhook Yanıtı: " + response.getContentText());
  } catch (err) {
    Logger.log("Salke Webhook Hatası: " + err.toString());
  }
}`;

  const copyScriptToClipboard = () => {
    navigator.clipboard.writeText(appsScriptCode);
    setCopiedScript(true);
    setTimeout(() => setCopiedScript(false), 2500);
  };

  const copyUrlToClipboard = () => {
    navigator.clipboard.writeText(webhookUrl);
    setCopiedUrl(true);
    setTimeout(() => setCopiedUrl(false), 2500);
  };

  const handleTestWebhook = async () => {
    stopPolling();
    try {
      setIsTesting(true);
      setTestStatus('⏳ Webhook tetiklendi, senkronizasyon arka planda başlatılıyor...');

      const res = await fetch('/api/webhook/sheets', {
        method: 'POST',
      });

      const responseText = await res.text();
      let data: { error?: string } = {};
      try {
        data = JSON.parse(responseText) as { error?: string };
      } catch {
        throw new Error(`Sunucu yanıtı: ${responseText.slice(0, 120)}`);
      }

      if (!res.ok) {
        throw new Error(data.error || 'Webhook isteği başarısız oldu.');
      }

      setTestStatus("⏳ E-tablo verisi arka planda işleniyor ve Supabase'e aktarılıyor...");

      const pollStart = Date.now();
      pollIntervalRef.current = setInterval(async () => {
        try {
          const pollRes = await fetch('/api/webhook/sheets');
          if (!pollRes.ok) return;
          const pollData = (await pollRes.json()) as {
            isSyncInProgress?: boolean;
            lastSyncResult?: {
              success?: boolean;
              totalRows?: number;
              durationMs?: number;
              error?: string;
            };
          };

          const elapsedSec = Math.round((Date.now() - pollStart) / 1000);

          if (pollData.isSyncInProgress) {
            setTestStatus(`⏳ Eşitleme devam ediyor (${elapsedSec}s)... Lütfen bekleyin.`);
            return;
          }

          stopPolling();
          setIsTesting(false);

          if (pollData.lastSyncResult && pollData.lastSyncResult.success) {
            const count = pollData.lastSyncResult.totalRows ?? 0;
            const duration = Math.round((pollData.lastSyncResult.durationMs || 0) / 1000);
            setTestStatus(
              `✅ Başarılı: ${count} sevkiyat senkronize edildi! (${duration > 0 ? duration + 's' : 'Tamamlandı'})`
            );
            onSyncCompleted?.();
          } else if (pollData.lastSyncResult && !pollData.lastSyncResult.success) {
            setTestStatus(`⚠️ Hata: ${pollData.lastSyncResult.error || 'Senkronizasyon tamamlanamadı'}`);
          } else {
            setTestStatus('✅ Webhook sinyali başarıyla iletildi.');
            onSyncCompleted?.();
          }
        } catch {
          // Geçici ağ hatası, polling'e devam et
        }
      }, 3000);

      pollTimeoutRef.current = setTimeout(() => {
        stopPolling();
        setIsTesting(false);
      }, 120000);
    } catch (err: unknown) {
      setTestStatus(`❌ ${err instanceof Error ? err.message : 'Bilinmeyen hata'}`);
      setIsTesting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-sm animate-fadeIn">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Başlık Alanı */}
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50/50 dark:bg-slate-800/40">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-emerald-500 to-teal-600 flex items-center justify-center text-white shadow-md shadow-emerald-500/20">
              <Zap className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center">
                Google Sheets Canlı Otomasyon Kurulumu (Webhook)
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Tabloda satır eklendiğinde veya güncellendiğinde portala anında otomatik yansısın.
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

        {/* Gövde */}
        <div className="p-6 space-y-6 overflow-y-auto">
          {/* Durum Özeti & Test */}
          <div className="bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center space-x-2 text-xs font-semibold text-emerald-800 dark:text-emerald-300">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
                <span>Canlı Webhook Servisi Aktif</span>
              </div>
              <p className="text-xs text-emerald-700 dark:text-emerald-400">
                Son Senkronizasyon: <span className="font-semibold">{lastSyncTime || 'Henüz yapılmadı'}</span>
              </p>
            </div>

            <div className="flex items-center space-x-2">
              <button
                onClick={handleTestWebhook}
                disabled={isTesting || isSyncing}
                className="inline-flex items-center space-x-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white shadow-xs transition-colors disabled:opacity-50"
              >
                <Play className={`w-3.5 h-3.5 ${isTesting ? 'animate-spin' : ''}`} />
                <span>{isTesting ? 'Test Ediliyor...' : 'Webhook Test Et'}</span>
              </button>
            </div>
          </div>

          {testStatus && (
            <div className="text-xs p-3 rounded-lg font-medium bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700">
              {testStatus}
            </div>
          )}

          {/* Webhook URL Kutusu */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1 flex items-center justify-between">
              <span>Webhook API Uç Noktası</span>
              <span className="text-[11px] text-slate-400 font-normal">x-webhook-secret başlığı ile korumalı</span>
            </label>
            <div className="flex items-center space-x-2">
              <input
                type="text"
                readOnly
                value={webhookUrl}
                className="flex-1 font-mono text-xs px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 select-all"
              />
              <button
                onClick={copyUrlToClipboard}
                className="inline-flex items-center space-x-1 px-3 py-2 text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors shrink-0"
              >
                {copiedUrl ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedUrl ? 'Kopyalandı' : 'Kopyala'}</span>
              </button>
            </div>
          </div>

          {/* 3 Adımda Kurulum Rehberi */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center">
              <Sparkles className="w-3.5 h-3.5 mr-1.5 text-blue-500" />
              Google E-Tabloda 3 Adımda Kurulum
            </h4>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
              <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40 space-y-1">
                <div className="font-bold text-blue-600 dark:text-blue-400 flex items-center">
                  <span className="w-5 h-5 rounded-full bg-blue-100 dark:bg-blue-950 text-center leading-5 mr-1.5 text-[11px]">1</span>
                  Apps Script&apos;i Açın
                </div>
                <p className="text-slate-600 dark:text-slate-400 text-[11px]">
                  Google E-Tablonuzda üst menüden <strong>Uzantılar ➔ Apps Script</strong> seçeneğine tıklayın ve <strong>Proje Ayarları</strong> bölümüne <code>SHEETS_WEBHOOK_SECRET</code> özelliğini ekleyin.
                </p>
              </div>

              <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40 space-y-1">
                <div className="font-bold text-blue-600 dark:text-blue-400 flex items-center">
                  <span className="w-5 h-5 rounded-full bg-blue-100 dark:bg-blue-950 text-center leading-5 mr-1.5 text-[11px]">2</span>
                  Kodu Yapıştırın
                </div>
                <p className="text-slate-600 dark:text-slate-400 text-[11px]">
                  Aşağıdaki hazır kodu kopyalayıp editördeki <code>Code.gs</code> dosyasına yapıştırın ve <strong>Kaydet</strong> butonuna basın.
                </p>
              </div>

              <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40 space-y-1">
                <div className="font-bold text-blue-600 dark:text-blue-400 flex items-center">
                  <span className="w-5 h-5 rounded-full bg-blue-100 dark:bg-blue-950 text-center leading-5 mr-1.5 text-[11px]">3</span>
                  Tetikleyici Ekleyin
                </div>
                <p className="text-slate-600 dark:text-slate-400 text-[11px]">
                  Sol menüdeki <strong>Tetikleyiciler (Saat)</strong> ➔ <strong>Tetikleyici Ekle</strong>: Etkinlik türünü <code>Değişiklik yapıldığında (On change)</code> seçip kaydedin.
                </p>
              </div>
            </div>
          </div>

          {/* Kopyalanabilir Google Apps Script Kodu */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center">
                <Code2 className="w-3.5 h-3.5 mr-1 text-slate-400" />
                Google Apps Script Kodu (Code.gs)
              </span>
              <button
                onClick={copyScriptToClipboard}
                className="inline-flex items-center space-x-1 px-2.5 py-1 text-xs font-semibold rounded-lg bg-blue-600 text-white hover:bg-blue-700 shadow-xs transition-colors"
              >
                {copiedScript ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                <span>{copiedScript ? 'Kod Kopyalandı!' : 'Kodu Kopyala'}</span>
              </button>
            </div>

            <pre className="font-mono text-[11px] p-3 rounded-xl bg-slate-900 text-slate-100 overflow-x-auto max-h-56 leading-relaxed border border-slate-800 select-all">
              {appsScriptCode}
            </pre>
          </div>
        </div>

        {/* Alt Kısım */}
        <div className="p-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50/50 dark:bg-slate-800/40">
          <p className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center">
            <ShieldCheck className="w-3.5 h-3.5 mr-1 text-emerald-500" />
            Gizli anahtar yalnızca sunucu ortam değişkeninde ve Apps Script Özelliklerinde saklanır.
          </p>
          <button
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold rounded-xl bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-200 hover:bg-slate-300 dark:hover:bg-slate-600 transition-colors"
          >
            Kapat
          </button>
        </div>
      </div>
    </div>
  );
}
