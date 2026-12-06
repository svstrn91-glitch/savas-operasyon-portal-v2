'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Truck,
  Lock,
  User,
  ShieldCheck,
  ArrowRight,
  Users,
  Sparkles,
  KeyRound,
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
    <div className="min-h-screen bg-[#090d16] text-slate-100 flex flex-col justify-center items-center p-4 sm:p-6 relative overflow-hidden">
      {/* İnce Izgara & Atmosferik Işıma Arka Planı */}
      <div className="absolute inset-0 bg-[radial-gradient(#1e293b_1px,transparent_1px)] [background-size:24px_24px] opacity-40 pointer-events-none" />
      <div className="absolute top-1/4 -left-20 w-[500px] h-[500px] bg-indigo-600/15 rounded-full blur-[130px] pointer-events-none" />
      <div className="absolute bottom-1/4 -right-20 w-[450px] h-[450px] bg-emerald-600/10 rounded-full blur-[130px] pointer-events-none" />

      <div className="w-full max-w-md z-10 space-y-6">
        {/* Logo ve Kurumsal Başlık */}
        <div className="text-center space-y-3">
          <div className="relative inline-flex items-center justify-center">
            <div className="absolute inset-0 rounded-2xl bg-indigo-500/25 blur-lg" />
            <div className="relative w-14 h-14 rounded-2xl bg-gradient-to-tr from-indigo-600 via-indigo-500 to-sky-500 flex items-center justify-center text-white shadow-xl shadow-indigo-500/25 border border-white/20">
              <Truck className="w-7 h-7" />
            </div>
          </div>
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
              SALKE <span className="bg-gradient-to-r from-indigo-400 via-indigo-300 to-sky-400 bg-clip-text text-transparent">LOJİSTİK</span>
            </h1>
            <p className="text-xs sm:text-sm text-slate-400 mt-1 font-medium">
              Operasyon & Sevkiyat Yönetim Portalı
            </p>
          </div>
        </div>

        {/* Kurumsal Giriş Kartı */}
        <div className="bg-[#0f172a]/90 border border-white/10 rounded-3xl p-6 sm:p-8 shadow-2xl shadow-black/60 backdrop-blur-xl space-y-5">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <span className="text-xs font-semibold text-slate-300 uppercase tracking-wider flex items-center">
              <ShieldCheck className="w-4 h-4 mr-1.5 text-indigo-400" /> Kurumsal Giriş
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
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Kullanıcı adınızı girin..."
                className="w-full px-4 py-2.5 text-sm rounded-xl border border-slate-700/80 bg-[#090d16]/90 text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 transition-all font-medium"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5 flex items-center">
                <Lock className="w-3.5 h-3.5 mr-1 text-slate-400" /> Şifre
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-4 py-2.5 text-sm rounded-xl border border-slate-700/80 bg-[#090d16]/90 text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 transition-all font-mono"
              />
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-indigo-600 via-indigo-600 to-indigo-500 hover:from-indigo-500 hover:to-indigo-400 active:from-indigo-700 active:to-indigo-600 text-white font-semibold text-sm shadow-lg shadow-indigo-600/30 transition-all flex items-center justify-center space-x-2 disabled:opacity-50 cursor-pointer"
            >
              <span>{isLoading ? 'Giriş Yapılıyor...' : 'Sisteme Giriş Yap'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          {/* Hızlı Operatör Seçimi */}
          <div className="pt-4 border-t border-slate-800 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-slate-400 flex items-center">
                <Users className="w-3.5 h-3.5 mr-1.5 text-indigo-400" /> Hızlı Kullanıcı Seçimi:
              </span>
              <span className="text-[10px] text-indigo-400 flex items-center font-medium">
                <Sparkles className="w-3 h-3 mr-0.5" /> Tek Tıkla
              </span>
            </div>

            <div className="grid grid-cols-3 gap-1.5">
              {USERS.map((u) => {
                const isSelected = username.toLowerCase() === u.username.toLowerCase();
                return (
                  <button
                    key={u.username}
                    type="button"
                    onClick={() => handleQuickLogin(u.username)}
                    className={`px-2.5 py-1.5 text-xs rounded-xl border font-medium transition-all text-left flex items-center space-x-1.5 cursor-pointer ${
                      isSelected
                        ? 'bg-indigo-600/25 border-indigo-500 text-white shadow-sm shadow-indigo-500/20'
                        : 'bg-[#090d16]/60 border-slate-800 text-slate-400 hover:text-slate-200 hover:bg-[#162036] hover:border-slate-700'
                    }`}
                  >
                    <span
                      className="w-2 h-2 rounded-full shrink-0 shadow-xs"
                      style={{ backgroundColor: u.avatar_color }}
                    />
                    <span className="truncate">{u.username}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center justify-center space-x-1.5 pt-1 text-[11px] text-slate-400">
              <KeyRound className="w-3 h-3 text-slate-500" />
              <span>Varsayılan Şifre:</span>
              <code className="text-indigo-300 font-mono bg-indigo-950/50 px-1.5 py-0.5 rounded border border-indigo-800/40 text-[10px]">
                salke2026*
              </code>
            </div>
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
