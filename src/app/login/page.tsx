'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Truck,
  Lock,
  User,
  ShieldCheck,
  ArrowRight,
  CheckCircle2,
  Users,
} from 'lucide-react';
import { USERS } from '@/lib/auth';

export default function LoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState('savas');
  const [password, setPassword] = useState('salke2026*');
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

      // Login successful, redirect to dashboard
      router.push('/');
      router.refresh();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Giriş yapılırken bir hata oluştu.';
      setError(msg);
    } finally {
      setIsLoading(false);
    }
  };

  const handleQuickLogin = (uName: string) => {
    setUsername(uName);
    setPassword('salke2026*');
  };

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 flex flex-col justify-center items-center p-4 relative overflow-hidden">
      {/* Arka Plan Efektleri */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-blue-600/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-indigo-600/10 rounded-full blur-3xl pointer-events-none" />

      <div className="w-full max-w-md z-10 space-y-6">
        {/* Logo ve Başlık */}
        <div className="text-center space-y-2">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-600 flex items-center justify-center text-white shadow-xl shadow-blue-500/20">
            <Truck className="w-7 h-7" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            SALKE <span className="text-blue-500">LOJİSTİK</span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-400">
            Operasyon & Sevkiyat Yönetim Portalı
          </p>
        </div>

        {/* Giriş Kartı */}
        <div className="bg-slate-800/90 border border-slate-700 rounded-3xl p-6 sm:p-8 shadow-2xl backdrop-blur-xl space-y-5">
          <div className="flex items-center justify-between pb-2 border-b border-slate-700/60">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider flex items-center">
              <ShieldCheck className="w-4 h-4 mr-1 text-blue-400" /> Kurumsal Giriş
            </span>
            <span className="text-[11px] text-emerald-400 bg-emerald-950/60 px-2.5 py-0.5 rounded-full border border-emerald-800 font-medium">
              SSL Korumalı
            </span>
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-rose-950/60 border border-rose-800 text-rose-300 text-xs flex items-center space-x-2">
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5 flex items-center">
                <User className="w-3.5 h-3.5 mr-1 text-slate-400" /> Kullanıcı Adı
              </label>
              <input
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Örn: savas, bucak, mustafa..."
                className="w-full px-4 py-2.5 text-sm rounded-xl border border-slate-600 bg-slate-900/80 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all font-medium"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5 flex items-center">
                <Lock className="w-3.5 h-3.5 mr-1 text-slate-400" /> Şifre
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-4 py-2.5 text-sm rounded-xl border border-slate-600 bg-slate-900/80 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all"
              />
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-3 px-4 rounded-xl bg-blue-600 hover:bg-blue-500 active:bg-blue-700 text-white font-bold text-sm shadow-lg shadow-blue-600/30 transition-all flex items-center justify-center space-x-2 disabled:opacity-50"
            >
              <span>{isLoading ? 'Giriş Yapılıyor...' : 'Sisteme Giriş Yap'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          {/* Hızlı Kullanıcı Seçici (Test Kolaylığı İçin) */}
          <div className="pt-4 border-t border-slate-700/60 space-y-2">
            <span className="text-[11px] font-semibold text-slate-400 flex items-center">
              <Users className="w-3.5 h-3.5 mr-1 text-slate-400" /> Hızlı Kullanıcı Seçimi (Tek Tıkla Giriş):
            </span>
            <div className="grid grid-cols-3 gap-1.5">
              {USERS.map((u) => (
                <button
                  key={u.username}
                  type="button"
                  onClick={() => handleQuickLogin(u.username)}
                  className={`px-2 py-1.5 text-xs rounded-lg border font-medium truncate transition-all text-left ${
                    username.toLowerCase() === u.username.toLowerCase()
                      ? 'bg-blue-600/30 border-blue-500 text-white'
                      : 'bg-slate-900/50 border-slate-700 text-slate-400 hover:text-slate-200 hover:bg-slate-900'
                  }`}
                >
                  <span
                    className="w-1.5 h-1.5 rounded-full inline-block mr-1"
                    style={{ backgroundColor: u.avatar_color }}
                  />
                  {u.username}
                </button>
              ))}
            </div>
            <p className="text-[10px] text-slate-500 text-center pt-1">
              Varsayılan Şifre: <code className="text-slate-300 font-mono">salke2026*</code>
            </p>
          </div>
        </div>

        {/* Alt Bilgi */}
        <p className="text-center text-[11px] text-slate-500">
          © 2026 Salke Lojistik Hizmetleri Ltd. Şti. Tüm hakları saklıdır.
        </p>
      </div>
    </div>
  );
}
