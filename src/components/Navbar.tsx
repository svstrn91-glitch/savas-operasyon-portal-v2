'use client';

import React, { useState, useEffect, useRef } from 'react';
import { User } from '@/lib/types';
import {
  Truck,
  PlusCircle,
  Database,
  Download,
  LogOut,
  Moon,
  Sun,
  ShieldCheck,
  User as UserIcon,
  RefreshCw,
  LayoutDashboard,
  ClipboardList,
  Zap,
  Bot,
  FileText,
  SlidersHorizontal,
  ChevronDown,
} from 'lucide-react';

interface NavbarProps {
  user: User | null;
  activeTab: 'dashboard' | 'shipments';
  onTabChange: (tab: 'dashboard' | 'shipments') => void;
  onOpenNewShipment: () => void;
  onOpenSupabaseModal?: () => void;
  onOpenWebhookModal?: () => void;
  onOpenTelegramModal?: () => void;
  onOpenReportModal?: () => void;
  onOpenVehicleFormatterModal?: () => void;
  onSyncSheets?: () => void;
  isSyncing?: boolean;
  lastSyncTime?: string | null;
  onExportExcel: () => void;
  onLogout: () => void;
  isSupabaseConnected: boolean;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  totalFilteredCount: number;
}

export default function Navbar({
  user,
  activeTab,
  onTabChange,
  onOpenNewShipment,
  onOpenSupabaseModal,
  onOpenWebhookModal,
  onOpenTelegramModal,
  onOpenReportModal,
  onOpenVehicleFormatterModal,
  onSyncSheets,
  isSyncing = false,
  lastSyncTime = null,
  onExportExcel,
  onLogout,
  isSupabaseConnected,
  theme,
  onToggleTheme,
  totalFilteredCount,
}: NavbarProps) {
  const [isToolsOpen, setIsToolsOpen] = useState(false);
  const toolsRef = useRef<HTMLDivElement>(null);

  // Menü dışına tıklandığında açılır menüyü kapat
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (toolsRef.current && !toolsRef.current.contains(e.target as Node)) {
        setIsToolsOpen(false);
      }
    };
    if (isToolsOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isToolsOpen]);

  return (
    <header className="sticky top-0 z-30 bg-white/95 dark:bg-[#090d16]/95 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800/80 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Sol Kısım: Logo & Başlık & Sekmeler */}
          <div className="flex items-center space-x-4 lg:space-x-6">
            <div
              className="flex items-center space-x-3 cursor-pointer group"
              onClick={() => onTabChange('dashboard')}
              title="Dashboard'a git"
            >
              <div className="relative">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-600 via-indigo-500 to-sky-500 flex items-center justify-center text-white shadow-md shadow-indigo-500/25 border border-white/20 group-hover:scale-105 transition-transform">
                  <Truck className="w-5 h-5" />
                </div>
              </div>
              <div>
                <div className="flex items-center space-x-1.5">
                  <span className="text-xl font-extrabold tracking-tight bg-gradient-to-r from-indigo-600 to-indigo-500 dark:from-indigo-400 dark:to-sky-400 bg-clip-text text-transparent">
                    SALKE
                  </span>
                  <span className="text-lg font-bold text-slate-800 dark:text-slate-100 tracking-tight">
                    LOJİSTİK
                  </span>
                  <span className="hidden xl:inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border border-indigo-500/20">
                    2026
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 hidden xl:block font-medium">
                  Operasyon & Sevkiyat Portalı
                </p>
              </div>
            </div>

            {/* Masaüstü Sekme Değiştirici */}
            <div className="hidden md:flex items-center space-x-1 bg-slate-100 dark:bg-[#0f172a] p-1 rounded-xl border border-slate-200/80 dark:border-slate-800">
              <button
                onClick={() => onTabChange('dashboard')}
                className={`inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  activeTab === 'dashboard'
                    ? 'bg-white dark:bg-[#162036] text-indigo-600 dark:text-indigo-400 shadow-xs border border-slate-200/60 dark:border-white/5'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                <LayoutDashboard className="w-4 h-4" />
                <span>Dashboard</span>
              </button>

              <button
                onClick={() => onTabChange('shipments')}
                className={`inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  activeTab === 'shipments'
                    ? 'bg-white dark:bg-[#162036] text-indigo-600 dark:text-indigo-400 shadow-xs border border-slate-200/60 dark:border-white/5'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                <ClipboardList className="w-4 h-4" />
                <span>Sevkiyat Listesi</span>
                <span
                  className={`ml-1 px-1.5 py-0.5 rounded-full text-[10px] font-bold tabular-nums ${
                    activeTab === 'shipments'
                      ? 'bg-indigo-100 text-indigo-700 dark:bg-indigo-950/80 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800/50'
                      : 'bg-slate-200/70 text-slate-700 dark:bg-slate-800 dark:text-slate-400'
                  }`}
                >
                  {totalFilteredCount}
                </span>
              </button>
            </div>
          </div>

          {/* Sağ Kısım: Aksiyon Butonları & Araçlar & Profil */}
          <div className="flex items-center space-x-2">
            {/* 1. Google Sheets Canlı Senkronizasyon Butonu (Yalnızca Yönetici) */}
            {onSyncSheets && (
              <button
                onClick={onSyncSheets}
                disabled={isSyncing}
                title={
                  lastSyncTime
                    ? `Son Eşitleme: ${lastSyncTime}\nGoogle Sheets (2026 Salke Main List) ile Canlı Eşitle`
                    : 'Google Sheets (2026 Salke Main List) ile Canlı Eşitle'
                }
                className="inline-flex items-center space-x-1.5 px-3 py-1.5 text-xs font-semibold rounded-xl border border-emerald-500/25 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-700 dark:text-emerald-400 transition-colors disabled:opacity-60 cursor-pointer shadow-xs"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 ${
                    isSyncing ? 'animate-spin' : ''
                  }`}
                />
                <span className="hidden sm:inline font-semibold">
                  {isSyncing ? 'Eşitleniyor...' : 'Sheets Eşitle'}
                </span>
                <span
                  className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"
                  title="Canlı Veri Hazır"
                />
              </button>
            )}

            {/* 2. Yeni Sevkiyat Ekle (Ana CTA) */}
            <button
              onClick={onOpenNewShipment}
              className="inline-flex items-center space-x-1.5 px-3 py-1.5 text-xs sm:text-sm font-semibold rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-500 hover:from-indigo-500 hover:to-indigo-400 active:from-indigo-700 active:to-indigo-600 text-white shadow-sm shadow-indigo-600/30 transition-all cursor-pointer"
            >
              <PlusCircle className="w-4 h-4" />
              <span className="hidden sm:inline">Yeni Sevkiyat</span>
              <span className="sm:hidden">Ekle</span>
            </button>

            {/* 3. Araçlar & Raporlar Açılır Menüsü */}
            <div className="relative" ref={toolsRef}>
              <button
                onClick={() => setIsToolsOpen(!isToolsOpen)}
                className={`inline-flex items-center space-x-1.5 px-2.5 sm:px-3 py-1.5 text-xs font-semibold rounded-xl border transition-all cursor-pointer ${
                  isToolsOpen
                    ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 shadow-xs'
                    : 'border-slate-200/80 dark:border-slate-800 bg-slate-50 dark:bg-[#0f172a] hover:bg-slate-100 dark:hover:bg-[#162036] text-slate-700 dark:text-slate-300'
                }`}
                title="Raporlama ve Entegrasyon Araçları"
              >
                <SlidersHorizontal className="w-3.5 h-3.5 text-indigo-500" />
                <span className="hidden md:inline">Araçlar</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 text-slate-400 transition-transform duration-200 ${
                    isToolsOpen ? 'rotate-180 text-indigo-500' : ''
                  }`}
                />
              </button>

              {/* Açılır Menü Penceresi */}
              {isToolsOpen && (
                <div className="absolute right-0 top-full mt-2 w-72 sm:w-80 rounded-2xl bg-white dark:bg-[#0f172a] border border-slate-200 dark:border-slate-800 shadow-2xl py-2 z-50 animate-fadeIn divide-y divide-slate-100 dark:divide-slate-800/80">
                  {/* Kategori 1: Raporlar & Dışa Aktar */}
                  <div className="p-1 space-y-0.5">
                    <div className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                      Raporlama & Çıktı
                    </div>

                    {onOpenReportModal && (
                      <button
                        onClick={() => {
                          setIsToolsOpen(false);
                          onOpenReportModal();
                        }}
                        className="w-full flex items-center space-x-3 px-3 py-2 rounded-xl text-left hover:bg-slate-100 dark:hover:bg-[#162036] transition-colors group cursor-pointer"
                      >
                        <div className="w-8 h-8 rounded-lg bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                          <FileText className="w-4 h-4" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                            Faaliyet Raporu (A4 PDF)
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                            Seçili dönemin kârlılık & güzergah çıktısı
                          </p>
                        </div>
                      </button>
                    )}

                    <button
                      onClick={() => {
                        setIsToolsOpen(false);
                        onExportExcel();
                      }}
                      className="w-full flex items-center space-x-3 px-3 py-2 rounded-xl text-left hover:bg-slate-100 dark:hover:bg-[#162036] transition-colors group cursor-pointer"
                    >
                      <div className="w-8 h-8 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                        <Download className="w-4 h-4" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-semibold text-slate-800 dark:text-slate-200 flex items-center justify-between">
                          <span>Excel Dışa Aktar</span>
                          <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-1.5 py-0.5 rounded-md">
                            .xlsx
                          </span>
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                          {totalFilteredCount} kayıtlı sevkiyatı indir
                        </p>
                      </div>
                    </button>
                  </div>

                  {/* Kategori 2: Entegrasyonlar & Otomasyon */}
                  <div className="p-1 space-y-0.5">
                    <div className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                      Operasyon & Otomasyon
                    </div>

                    {onOpenVehicleFormatterModal && (
                      <button
                        onClick={() => {
                          setIsToolsOpen(false);
                          onOpenVehicleFormatterModal();
                        }}
                        className="w-full flex items-center space-x-3 px-3 py-2 rounded-xl text-left hover:bg-slate-100 dark:hover:bg-[#162036] transition-colors group cursor-pointer"
                      >
                        <div className="w-8 h-8 rounded-lg bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                          <Truck className="w-4 h-4" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-semibold text-slate-800 dark:text-slate-200 flex items-center space-x-1.5">
                            <span>Araç & Şoför Düzenleyici</span>
                            <span className="text-[10px] font-bold text-indigo-600 dark:text-indigo-400 bg-indigo-500/10 px-1.5 py-0.5 rounded">
                              Hızlı
                            </span>
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                            WhatsApp metnini ayıkla & kopyala
                          </p>
                        </div>
                      </button>
                    )}

                    {onOpenTelegramModal && (
                      <button
                        onClick={() => {
                          setIsToolsOpen(false);
                          onOpenTelegramModal();
                        }}
                        className="w-full flex items-center space-x-3 px-3 py-2 rounded-xl text-left hover:bg-slate-100 dark:hover:bg-[#162036] transition-colors group cursor-pointer"
                      >
                        <div className="w-8 h-8 rounded-lg bg-sky-500/10 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                          <Bot className="w-4 h-4" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-semibold text-slate-800 dark:text-slate-200 flex items-center space-x-1.5">
                            <span>Telegram Yönetici Botu</span>
                            <span className="w-1.5 h-1.5 rounded-full bg-sky-500 animate-pulse" />
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                            Günlük ciro ve durum bildirimleri
                          </p>
                        </div>
                      </button>
                    )}

                    {onOpenWebhookModal && (
                      <button
                        onClick={() => {
                          setIsToolsOpen(false);
                          onOpenWebhookModal();
                        }}
                        className="w-full flex items-center space-x-3 px-3 py-2 rounded-xl text-left hover:bg-slate-100 dark:hover:bg-[#162036] transition-colors group cursor-pointer"
                      >
                        <div className="w-8 h-8 rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                          <Zap className="w-4 h-4" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                            Sheets Webhook Otomasyonu
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                            Canlı e-tablo tetikleyici rehberi
                          </p>
                        </div>
                      </button>
                    )}

                    {onOpenSupabaseModal && (
                      <button
                        onClick={() => {
                          setIsToolsOpen(false);
                          onOpenSupabaseModal();
                        }}
                        className="w-full flex items-center space-x-3 px-3 py-2 rounded-xl text-left hover:bg-slate-100 dark:hover:bg-[#162036] transition-colors group cursor-pointer"
                      >
                        <div className="w-8 h-8 rounded-lg bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                          <Database className="w-4 h-4" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-semibold text-slate-800 dark:text-slate-200 flex items-center justify-between">
                            <span>Supabase Veritabanı</span>
                            <span
                              className={`text-[10px] font-bold px-1.5 py-0.5 rounded-md ${
                                isSupabaseConnected
                                  ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                                  : 'bg-amber-500/10 text-amber-600 dark:text-amber-400'
                              }`}
                            >
                              {isSupabaseConnected ? 'Canlı DB' : 'Yerel Veri'}
                            </span>
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                            Bulut veri bağlantısı ve ayarları
                          </p>
                        </div>
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* 4. Tema Butonu */}
            <button
              onClick={onToggleTheme}
              className="p-2 rounded-xl text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#162036] transition-colors cursor-pointer"
              title="Tema Değiştir"
            >
              {theme === 'dark' ? (
                <Sun className="w-4 h-4 text-amber-400" />
              ) : (
                <Moon className="w-4 h-4 text-indigo-600" />
              )}
            </button>

            {/* 5. Kullanıcı Profili ve Çıkış */}
            {user ? (
              <div className="flex items-center pl-2 border-l border-slate-200/80 dark:border-slate-800 space-x-2">
                <div className="flex items-center space-x-2">
                  <div
                    className="w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold uppercase shadow-xs ring-2 ring-indigo-500/20"
                    style={{ backgroundColor: user.avatar_color || '#4F46E5' }}
                    title={user.full_name}
                  >
                    {user.username.slice(0, 2)}
                  </div>
                  <div className="hidden lg:block text-left">
                    <p className="text-xs font-semibold text-slate-800 dark:text-slate-200 leading-tight">
                      {user.full_name}
                    </p>
                    <p className="text-[10px] text-slate-500 dark:text-slate-400 flex items-center space-x-1">
                      {user.role === 'admin' ? (
                        <span className="text-indigo-600 dark:text-indigo-400 flex items-center font-medium">
                          <ShieldCheck className="w-2.5 h-2.5 mr-0.5 inline" /> Yönetici
                        </span>
                      ) : (
                        <span className="text-emerald-600 dark:text-emerald-400 flex items-center font-medium">
                          <UserIcon className="w-2.5 h-2.5 mr-0.5 inline" /> Operasyon
                        </span>
                      )}
                    </p>
                  </div>
                </div>

                <button
                  onClick={onLogout}
                  title="Çıkış Yap"
                  className="p-1.5 rounded-xl text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : null}
          </div>
        </div>

        {/* Mobil Sekme Değiştirici */}
        <div className="md:hidden flex items-center justify-center pb-2.5 pt-0.5">
          <div className="flex w-full items-center space-x-1 bg-slate-100 dark:bg-[#0f172a] p-1 rounded-xl border border-slate-200/80 dark:border-slate-800">
            <button
              onClick={() => onTabChange('dashboard')}
              className={`flex-1 inline-flex items-center justify-center space-x-1.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                activeTab === 'dashboard'
                  ? 'bg-white dark:bg-[#162036] text-indigo-600 dark:text-indigo-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              <LayoutDashboard className="w-3.5 h-3.5" />
              <span>Dashboard</span>
            </button>
            <button
              onClick={() => onTabChange('shipments')}
              className={`flex-1 inline-flex items-center justify-center space-x-1.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                activeTab === 'shipments'
                  ? 'bg-white dark:bg-[#162036] text-indigo-600 dark:text-indigo-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              <ClipboardList className="w-3.5 h-3.5" />
              <span>Sevkiyat Listesi</span>
              <span className="ml-1 px-1.5 py-0.5 rounded-full text-[10px] font-bold tabular-nums bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                {totalFilteredCount}
              </span>
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
