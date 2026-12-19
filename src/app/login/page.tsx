'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Truck,
  Lock,
  User,
  ShieldCheck,
  ArrowRight,
} from 'lucide-react';

export default function LoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Giriş başarısız oldu.');
      }

      router.push('/');
      router.refresh();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Giriş yapılırken bir hata oluştu.';
      setError(msg);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0b1622] text-[#edf4fa] flex flex-col justify-center items-center p-4 sm:p-6 relative overflow-hidden">
      {/* İnce Izgara & Salke Kurumsal Atmosferik Işıma Arka Planı */}
      <div className="absolute inset-0 bg-[radial-gradient(#1f3b56_1px,transparent_1px)] [background-size:24px_24px] opacity-40 pointer-events-none" />
      <div className="absolute top-1/4 -left-20 w-[500px] h-[500px] bg-[#34ccff]/10 rounded-full blur-[130px] pointer-events-none" />
      <div className="absolute bottom-1/4 -right-20 w-[450px] h-[450px] bg-[#183650]/45 rounded-full blur-[130px] pointer-events-none" />

      <div className="w-full max-w-md z-10 space-y-6">
        {/* Logo ve Kurumsal Başlık */}
        <div className="text-center space-y-3">
          <div className="relative inline-flex items-center justify-center">
            <div className="absolute inset-0 rounded-2xl bg-[#34ccff]/25 blur-lg" />
            <div className="relative w-14 h-14 rounded-2xl bg-gradient-to-tr from-[#183650] via-[#0284c7] to-[#34ccff] flex items-center justify-center text-white shadow-xl shadow-[#0284c7]/25 border border-white/20">
              <Truck className="w-7 h-7" />
            </div>
          </div>
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
              SALKE <span className="bg-gradient-to-r from-[#34ccff] via-[#76d8ff] to-[#34ccff] bg-clip-text text-transparent">LOJİSTİK</span>
            </h1>
            <p className="text-xs sm:text-sm text-[#94adc4] mt-1 font-medium">
              Operasyon & Sevkiyat Yönetim Portalı
            </p>
          </div>
        </div>

        {/* Kurumsal Giriş Kartı */}
        <div className="bg-[#112233]/92 border border-[#1f3b56] rounded-3xl p-6 sm:p-8 shadow-2xl shadow-black/60 backdrop-blur-xl space-y-5">
          <div className="flex items-center justify-between pb-3 border-b border-[#1f3b56]">
            <span className="text-xs font-semibold text-slate-200 uppercase tracking-wider flex items-center">
              <ShieldCheck className="w-4 h-4 mr-1.5 text-[#34ccff]" /> Kurumsal Giriş
            </span>
            <span className="text-[11px] text-emerald-400 bg-emerald-950/60 px-2.5 py-0.5 rounded-full border border-emerald-800/80 font-medium flex items-center">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 mr-1.5 animate-pulse" />
              SSL Korumalı
            </span>
          </div>

          {error && (
            <div className="p-3.5 rounded-xl bg-rose-950/60 border border-rose-800/80 text-rose-300 text-xs flex items-center space-x-2 animate-fadeIn">
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5 flex items-center">
                <User className="w-3.5 h-3.5 mr-1 text-slate-400" /> Kullanıcı Adı
              </label>
              <input
                type="text"
                required
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Kullanıcı adınızı girin..."
                className="w-full px-4 py-2.5 text-sm rounded-xl border border-[#1f3b56] bg-[#0b1622]/90 text-white placeholder-slate-500 focus:outline-none focus:border-[#34ccff] focus:ring-2 focus:ring-[#34ccff]/20 transition-all font-medium"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5 flex items-center">
                <Lock className="w-3.5 h-3.5 mr-1 text-slate-400" /> Şifre
              </label>
              <input
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-4 py-2.5 text-sm rounded-xl border border-[#1f3b56] bg-[#0b1622]/90 text-white placeholder-slate-500 focus:outline-none focus:border-[#34ccff] focus:ring-2 focus:ring-[#34ccff]/20 transition-all font-mono"
              />
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-[#0284c7] via-[#0ea5e9] to-[#0284c7] hover:from-[#0369a1] hover:via-[#0284c7] hover:to-[#0369a1] text-white font-semibold text-sm shadow-lg shadow-[#0284c7]/30 transition-all flex items-center justify-center space-x-2 disabled:opacity-50 cursor-pointer"
            >
              <span>{isLoading ? 'Giriş Yapılıyor...' : 'Sisteme Giriş Yap'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <p className="pt-2 border-t border-[#1f3b56] text-center text-[11px] text-[#94adc4]">
            Hesap veya şifre desteği için sistem yöneticinizle iletişime geçin.
          </p>
        </div>

        {/* Alt Bilgi */}
        <p className="text-center text-[11px] text-slate-500">
          © 2026 Salke Lojistik Hizmetleri Ltd. Şti. Tüm hakları saklıdır.
        </p>
      </div>
    </div>
  );
}
