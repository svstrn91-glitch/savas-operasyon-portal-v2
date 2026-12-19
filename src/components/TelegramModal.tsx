'use client';

import React, { useState } from 'react';
import { X, Send, Bot, CheckCircle2, AlertTriangle, Clock, ExternalLink } from 'lucide-react';

interface TelegramModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function TelegramModal({ isOpen, onClose }: TelegramModalProps) {
  const [isSending, setIsSending] = useState(false);
  const [resultMessage, setResultMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  if (!isOpen) return null;

  const handleSendTestSummary = async () => {
    setIsSending(true);
    setResultMessage(null);

    try {
      const res = await fetch('/api/telegram/summary', { method: 'POST' });
      const data = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(data.error || data.message || 'Telegram mesajı iletilemedi.');
      }

      setResultMessage({
        type: 'success',
        text: '✅ Günlük ve aylık yönetici özeti başarıyla Telegram hesabınıza gönderildi!',
      });
    } catch (err: unknown) {
      setResultMessage({
        type: 'error',
        text: `❌ Hata: ${err instanceof Error ? err.message : 'Mesaj gönderilemedi. Bot ile sohbeti başlattığınızdan emin olun.'}`,
      });
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-xs animate-fadeIn">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-lg w-full shadow-2xl overflow-hidden transition-colors">
        {/* Başlık Alanı */}
        <div className="px-6 py-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-gradient-to-r from-sky-500/10 via-blue-500/5 to-transparent">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-2xl bg-sky-500 flex items-center justify-center text-white shadow-md shadow-sky-500/30">
              <Bot className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Telegram Yönetici Özeti Botu
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                @salke_operasyon_bot • Otomatik Gün Sonu Raporları
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* İçerik */}
        <div className="p-6 space-y-5">
          {/* Durum Kartı */}
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80 space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-500 dark:text-slate-400 font-medium">Bağlı Bot:</span>
              <span className="font-bold text-sky-600 dark:text-sky-400 flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" /> @salke_operasyon_bot
              </span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-500 dark:text-slate-400 font-medium">Hedef Chat ID:</span>
              <span className="font-mono font-semibold text-slate-700 dark:text-slate-300">Sunucu Ortam Değişkeni (TELEGRAM_CHAT_ID)</span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-500 dark:text-slate-400 font-medium">Otomatik Gönderim (Cron):</span>
              <span className="font-semibold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                <Clock className="w-3.5 h-3.5" /> Her Akşam 19:00 (TR Saati)
              </span>
            </div>
          </div>

          {/* Adım Uyarısı: Botu Başlatma */}
          <div className="p-4 rounded-2xl bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/50 flex items-start space-x-3">
            <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <div className="text-xs text-amber-900 dark:text-amber-200 space-y-1">
              <p className="font-bold">Önemli İlk Adım (Zorunlu):</p>
              <p>
                Telegram güvenlik kuralları gereği botun size mesaj gönderebilmesi için bota Telegram üzerinden en az bir kez <b>&quot;Başlat / Start&quot;</b> demiş olmanız gerekir.
              </p>
              <div className="pt-1">
                <a
                  href="https://t.me/salke_operasyon_bot"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-bold text-sky-600 dark:text-sky-400 hover:underline"
                >
                  t.me/salke_operasyon_bot linkine tıkla ve Başlat &apos;a bas <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </div>
          </div>

          {/* Geri Bildirim Mesajı */}
          {resultMessage && (
            <div
              className={`p-3.5 rounded-xl text-xs font-medium border animate-fadeIn ${
                resultMessage.type === 'success'
                  ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
                  : 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200'
              }`}
            >
              {resultMessage.text}
            </div>
          )}

          {/* Eylem Butonu */}
          <div className="pt-2 flex flex-col gap-2">
            <button
              onClick={handleSendTestSummary}
              disabled={isSending}
              className="w-full flex items-center justify-center space-x-2 py-3 px-4 rounded-xl bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-600 hover:to-blue-700 text-white font-bold text-sm shadow-md shadow-sky-500/25 transition-all disabled:opacity-60 cursor-pointer"
            >
              <Send className={`w-4 h-4 ${isSending ? 'animate-pulse' : ''}`} />
              <span>{isSending ? 'Özet Gönderiliyor...' : 'Günün Özetini Telegram\'a Gönder (Şimdi Test Et)'}</span>
            </button>
            <p className="text-[11px] text-center text-slate-400 dark:text-slate-500">
              Butona bastığınızda günlük ve aylık operasyonel-finansal özet derlenerek anında Telegram&apos;ınıza iletilir.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
