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
    <header className="sticky top-0 z-30 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Sol Kısım: Logo & Başlık & Sekmeler */}
          <div className="flex items-center space-x-4 lg:space-x-6">
            <div
              className="flex items-center space-x-3 cursor-pointer"
              onClick={() => onTabChange('dashboard')}
              title="Dashboard'a git"
            >
              <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-600 flex items-center justify-center text-white shadow-md shadow-blue-500/20">
                <Truck className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center space-x-2">
                  <span className="text-xl font-bold tracking-tight bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
                    SALKE
                  </span>
                  <span className="text-lg font-semibold text-slate-800 dark:text-slate-200">
                    LOJİSTİK
                  </span>
                  <span className="hidden xl:inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800 dark:bg-blue-900/50 dark:text-blue-300">
                    2026 Operasyon
                  </span>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 hidden xl:block">
                  Sevkiyat, Kârlılık ve Filo Takip Portalı
                </p>
              </div>
            </div>

            {/* Masaüstü Sekme Değiştirici */}
            <div className="hidden md:flex items-center space-x-1 bg-slate-100 dark:bg-slate-800/90 p-1 rounded-xl border border-slate-200 dark:border-slate-700/80">
              <button
                onClick={() => onTabChange('dashboard')}
                className={`inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  activeTab === 'dashboard'
                    ? 'bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                <LayoutDashboard className="w-4 h-4" />
                <span>Dashboard</span>
              </button>

              <button
                onClick={() => onTabChange('shipments')}
                className={`inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  activeTab === 'shipments'
                    ? 'bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                <ClipboardList className="w-4 h-4" />
                <span>Sevkiyat Listesi</span>
                <span
                  className={`ml-1 px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
                    activeTab === 'shipments'
                      ? 'bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300'
                      : 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-300'
                  }`}
                >
                  {totalFilteredCount}
                </span>
              </button>
            </div>
          </div>

          {/* Sağ Kısım: Aksiyon Butonları & Kullanıcı Profili */}
          <div className="flex items-center space-x-2 sm:space-x-3">
            {/* Supabase Durum Butonu */}
            <button
              onClick={onOpenSupabaseModal}
              title={isSupabaseConnected ? 'Supabase Bağlı (Canlı DB)' : 'Supabase Bağlantısı Yapılandır'}
              className="inline-flex items-center space-x-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 transition-colors"
            >
              <Database className="w-3.5 h-3.5 text-blue-500" />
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
                className="inline-flex items-center space-x-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-emerald-200 dark:border-emerald-800/60 bg-emerald-50/80 dark:bg-emerald-950/40 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300 transition-colors disabled:opacity-60 shadow-sm"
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
                  className="p-1.5 text-emerald-600 dark:text-emerald-400 hover:text-emerald-800 dark:hover:text-emerald-200 hover:bg-emerald-100 dark:hover:bg-emerald-900/40 rounded-lg transition-colors border border-emerald-200/80 dark:border-emerald-800/40"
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
                className="inline-flex items-center space-x-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-sky-200 dark:border-sky-800/60 bg-sky-50/80 dark:bg-sky-950/40 hover:bg-sky-100 dark:hover:bg-sky-900/50 text-sky-700 dark:text-sky-300 transition-colors shadow-sm"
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
                className="inline-flex items-center space-x-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-indigo-200 dark:border-indigo-800/60 bg-indigo-50/80 dark:bg-indigo-950/40 hover:bg-indigo-100 dark:hover:bg-indigo-900/50 text-indigo-700 dark:text-indigo-300 transition-colors shadow-sm"
              >
                <FileText className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                <span className="hidden md:inline">Faaliyet Raporu</span>
              </button>
            )}

            {/* Dışa Aktar (Excel / CSV) */}
            <button
              onClick={onExportExcel}
              title={`${totalFilteredCount} sevkiyatı Excel olarak indir`}
              className="inline-flex items-center space-x-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 transition-colors shadow-sm"
            >
              <Download className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              <span className="hidden md:inline">Excel İndir</span>
            </button>

            {/* Yeni Sevkiyat Ekle Butonu */}
            <button
              onClick={onOpenNewShipment}
              className="inline-flex items-center space-x-1.5 px-3.5 py-1.5 text-xs sm:text-sm font-semibold rounded-lg bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white shadow-sm shadow-blue-600/30 transition-colors"
            >
              <PlusCircle className="w-4 h-4" />
              <span>Yeni Sevkiyat</span>
            </button>

            {/* Tema Butonu */}
            <button
              onClick={onToggleTheme}
              className="p-2 rounded-lg text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              title="Tema Değiştir"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            {/* Kullanıcı Profili ve Çıkış */}
            {user ? (
              <div className="flex items-center pl-2 border-l border-slate-200 dark:border-slate-800 space-x-2">
                <div className="flex items-center space-x-2">
                  <div
                    className="w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold uppercase shadow-sm"
                    style={{ backgroundColor: user.avatar_color || '#3B82F6' }}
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
                        <span className="text-blue-600 dark:text-blue-400 flex items-center font-medium">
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
                  className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : null}
          </div>
        </div>

        {/* Mobil Sekme Değiştirici */}
        <div className="md:hidden flex items-center justify-center pb-2.5 pt-0.5">
          <div className="flex w-full items-center space-x-1 bg-slate-100 dark:bg-slate-800/90 p-1 rounded-xl border border-slate-200 dark:border-slate-700/80">
            <button
              onClick={() => onTabChange('dashboard')}
              className={`flex-1 inline-flex items-center justify-center space-x-1.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                activeTab === 'dashboard'
                  ? 'bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              <LayoutDashboard className="w-3.5 h-3.5" />
              <span>Dashboard</span>
            </button>
            <button
              onClick={() => onTabChange('shipments')}
              className={`flex-1 inline-flex items-center justify-center space-x-1.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                activeTab === 'shipments'
                  ? 'bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              <ClipboardList className="w-3.5 h-3.5" />
              <span>Sevkiyat Listesi</span>
              <span className="ml-1 px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300">
                {totalFilteredCount}
              </span>
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
