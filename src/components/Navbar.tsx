'use client';

import React from 'react';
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
} from 'lucide-react';

interface NavbarProps {
  user: User | null;
  activeTab: 'dashboard' | 'shipments';
  onTabChange: (tab: 'dashboard' | 'shipments') => void;
  onOpenNewShipment: () => void;
  onOpenSupabaseModal: () => void;
  onOpenWebhookModal?: () => void;
  onOpenTelegramModal?: () => void;
  onOpenReportModal?: () => void;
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
  return (
    <header className="sticky top-0 z-30 bg-white/90 dark:bg-[#090d16]/90 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800/80 transition-colors">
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
                    2026 Operasyon
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 hidden xl:block font-medium">
                  Sevkiyat, Kârlılık ve Filo Takip Portalı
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

          {/* Sağ Kısım: Aksiyon Butonları & Kullanıcı Profili */}
          <div className="flex items-center space-x-1.5 sm:space-x-2">
            {/* Supabase Durum Butonu */}
            <button
              onClick={onOpenSupabaseModal}
              title={isSupabaseConnected ? 'Supabase Bağlı (Canlı DB)' : 'Supabase Bağlantısı Yapılandır'}
              className="inline-flex items-center space-x-1.5 px-2.5 py-1.5 text-xs font-medium rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50 dark:bg-[#0f172a] hover:bg-slate-100 dark:hover:bg-[#162036] text-slate-700 dark:text-slate-300 transition-colors cursor-pointer"
            >
              <Database className="w-3.5 h-3.5 text-indigo-500" />
              <span className="hidden md:inline">Supabase</span>
              <span
                className={`w-2 h-2 rounded-full ${
                  isSupabaseConnected ? 'bg-emerald-500 animate-pulse' : 'bg-amber-400'
                }`}
              />
            </button>

            {/* Google Sheets Canlı Senkronizasyon Butonu & Webhook Rehberi */}
            <div className="flex items-center space-x-1">
              <button
                onClick={onSyncSheets}
                disabled={isSyncing}
                title={
                  lastSyncTime
                    ? `Son Sheets Eşitleme: ${lastSyncTime}\nGoogle Sheets (2026 Salke Main List) ile Canlı Eşitle`
                    : 'Google Sheets (2026 Salke Main List) ile Canlı Eşitle'
                }
                className="inline-flex items-center space-x-1.5 px-2.5 py-1.5 text-xs font-medium rounded-xl border border-emerald-500/20 bg-emerald-500/10 hover:bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 transition-colors disabled:opacity-60 cursor-pointer shadow-xs"
              >
                <RefreshCw className={`w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 ${isSyncing ? 'animate-spin' : ''}`} />
                <span className="hidden md:inline font-semibold">
                  {isSyncing ? 'Eşitleniyor...' : 'Sheets Eşitle'}
                </span>
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" title="Canlı Otomasyon Aktif" />
              </button>

              {onOpenWebhookModal && (
                <button
                  onClick={onOpenWebhookModal}
                  title="Google Sheets Canlı Otomasyon (Webhook) Kurulumunu Aç"
                  className="p-1.5 text-emerald-600 dark:text-emerald-400 hover:text-emerald-800 dark:hover:text-emerald-200 hover:bg-emerald-500/10 rounded-xl transition-colors border border-emerald-500/20 cursor-pointer"
                >
                  <Zap className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Telegram Yönetici Özeti Botu Butonu */}
            {onOpenTelegramModal && (
              <button
                onClick={onOpenTelegramModal}
                title="Telegram Günlük Yönetici Özeti Botu (@salke_operasyon_bot)"
                className="inline-flex items-center space-x-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-xl border border-sky-500/20 bg-sky-500/10 hover:bg-sky-500/15 text-sky-700 dark:text-sky-400 transition-colors shadow-xs cursor-pointer"
              >
                <Bot className="w-3.5 h-3.5 text-sky-500" />
                <span className="hidden md:inline">Telegram Bot</span>
                <span className="w-1.5 h-1.5 rounded-full bg-sky-500 animate-pulse" />
              </button>
            )}

            {/* Faaliyet Raporu (PDF) Butonu */}
            {onOpenReportModal && (
              <button
                onClick={onOpenReportModal}
                title="Seçilen dönemin Kurumsal Faaliyet Raporunu (A4 PDF) görüntüle ve yazdır"
                className="inline-flex items-center space-x-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-xl border border-indigo-500/20 bg-indigo-500/10 hover:bg-indigo-500/15 text-indigo-700 dark:text-indigo-400 transition-colors shadow-xs cursor-pointer"
              >
                <FileText className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                <span className="hidden md:inline">Faaliyet Raporu</span>
              </button>
            )}

            {/* Dışa Aktar (Excel / CSV) */}
            <button
              onClick={onExportExcel}
              title={`${totalFilteredCount} sevkiyatı Excel olarak indir`}
              className="inline-flex items-center space-x-1.5 px-2.5 sm:px-3 py-1.5 text-xs font-medium rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#0f172a] hover:bg-slate-50 dark:hover:bg-[#162036] text-slate-700 dark:text-slate-300 transition-colors shadow-xs cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              <span className="hidden md:inline">Excel</span>
            </button>

            {/* Yeni Sevkiyat Ekle Butonu */}
            <button
              onClick={onOpenNewShipment}
              className="inline-flex items-center space-x-1.5 px-3 py-1.5 text-xs sm:text-sm font-semibold rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-500 hover:from-indigo-500 hover:to-indigo-400 active:from-indigo-700 active:to-indigo-600 text-white shadow-sm shadow-indigo-600/30 transition-all cursor-pointer"
            >
              <PlusCircle className="w-4 h-4" />
              <span className="hidden sm:inline">Yeni Sevkiyat</span>
              <span className="sm:hidden">Ekle</span>
            </button>

            {/* Tema Butonu */}
            <button
              onClick={onToggleTheme}
              className="p-2 rounded-xl text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#162036] transition-colors cursor-pointer"
              title="Tema Değiştir"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-indigo-600" />}
            </button>

            {/* Kullanıcı Profili ve Çıkış */}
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
