'use client';

import React from 'react';
import { DashboardStats } from '@/lib/types';
import { formatCurrency, formatNumber } from '@/lib/utils';
import {
  PackageCheck,
  TrendingUp,
  Receipt,
  FileCheck2,
  Percent,
  Truck,
  ArrowUpRight,
} from 'lucide-react';

interface KpiCardsProps {
  stats: DashboardStats;
}

export default function KpiCards({ stats }: KpiCardsProps) {
  const marginPercent = Number((stats.averageMargin * 100).toFixed(1));
  const isHealthyMargin = marginPercent >= 12;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3.5 sm:gap-4">
      {/* 1. Toplam Sevkiyat */}
      <div className="relative group bg-white dark:bg-[#0f172a] border border-slate-200/80 dark:border-white/10 rounded-2xl p-4 sm:p-4.5 shadow-xs hover:shadow-md transition-all duration-200 overflow-hidden">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
            Toplam Sevkiyat
          </span>
          <div className="w-8 h-8 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 flex items-center justify-center text-indigo-600 dark:text-indigo-400 border border-indigo-200/50 dark:border-indigo-800/40">
            <PackageCheck className="w-4 h-4" />
          </div>
        </div>
        <div className="mt-3">
          <h3 className="text-2xl font-extrabold text-slate-900 dark:text-white tabular-nums tracking-tight">
            {formatNumber(stats.totalCount)}
          </h3>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 flex items-center font-medium">
            <span>İşlem gören kayıt</span>
          </p>
        </div>
      </div>

      {/* 2. Toplam Ciro (Satış) */}
      <div className="relative group bg-white dark:bg-[#0f172a] border border-indigo-200/60 dark:border-indigo-500/25 rounded-2xl p-4 sm:p-4.5 shadow-xs hover:shadow-md transition-all duration-200 overflow-hidden bg-gradient-to-br from-white to-indigo-50/30 dark:from-[#0f172a] dark:to-indigo-950/20">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-indigo-700 dark:text-indigo-300 uppercase tracking-wider">
            Toplam Ciro (Satış)
          </span>
          <div className="w-8 h-8 rounded-xl bg-indigo-500/10 dark:bg-indigo-500/20 flex items-center justify-center text-indigo-600 dark:text-indigo-400 border border-indigo-500/20">
            <TrendingUp className="w-4 h-4" />
          </div>
        </div>
        <div className="mt-3">
          <h3 className="text-xl font-extrabold text-indigo-600 dark:text-indigo-400 tabular-nums tracking-tight truncate">
            {formatCurrency(stats.totalSatis)}
          </h3>
          <p className="text-[11px] text-indigo-700/80 dark:text-indigo-300/70 mt-1 font-medium">
            Faturalandırılan tutar
          </p>
        </div>
      </div>

      {/* 3. Toplam Maliyet (Alış) */}
      <div className="relative group bg-white dark:bg-[#0f172a] border border-slate-200/80 dark:border-white/10 rounded-2xl p-4 sm:p-4.5 shadow-xs hover:shadow-md transition-all duration-200 overflow-hidden">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
            Toplam Maliyet (Alış)
          </span>
          <div className="w-8 h-8 rounded-xl bg-slate-100 dark:bg-slate-800/80 flex items-center justify-center text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-700/50">
            <Receipt className="w-4 h-4" />
          </div>
        </div>
        <div className="mt-3">
          <h3 className="text-xl font-bold text-slate-800 dark:text-slate-200 tabular-nums tracking-tight truncate">
            {formatCurrency(stats.totalAlis)}
          </h3>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 font-medium">
            Taşıyıcı / nakliyeci maliyeti
          </p>
        </div>
      </div>

      {/* 4. Net Kâr (Zümrüt Yeşil Vurgulu) */}
      <div className="relative group bg-white dark:bg-[#0f172a] border border-emerald-300/80 dark:border-emerald-500/30 rounded-2xl p-4 sm:p-4.5 shadow-xs hover:shadow-md transition-all duration-200 overflow-hidden bg-gradient-to-br from-emerald-50/40 via-white to-emerald-50/20 dark:from-emerald-950/25 dark:via-[#0f172a] dark:to-emerald-950/15">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-emerald-700 dark:text-emerald-400 uppercase tracking-wider flex items-center">
            Net Kâr
          </span>
          <div className="w-8 h-8 rounded-xl bg-emerald-500/10 dark:bg-emerald-500/20 flex items-center justify-center text-emerald-600 dark:text-emerald-400 border border-emerald-500/25">
            <ArrowUpRight className="w-4 h-4" />
          </div>
        </div>
        <div className="mt-3">
          <h3 className="text-xl font-extrabold text-emerald-600 dark:text-emerald-400 tabular-nums tracking-tight truncate">
            {formatCurrency(stats.totalKar)}
          </h3>
          <p className="text-[11px] text-emerald-700 dark:text-emerald-400 mt-1 font-medium flex items-center">
            <span>Komisyonlar düşülmüş</span>
          </p>
        </div>
      </div>

      {/* 5. Kâr Marjı % (İbre / İlerleme Çubuklu) */}
      <div className="relative group bg-white dark:bg-[#0f172a] border border-slate-200/80 dark:border-white/10 rounded-2xl p-4 sm:p-4.5 shadow-xs hover:shadow-md transition-all duration-200 overflow-hidden">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
            Kâr Marjı
          </span>
          <div className="w-8 h-8 rounded-xl bg-amber-50 dark:bg-amber-950/60 flex items-center justify-center text-amber-600 dark:text-amber-400 border border-amber-200/50 dark:border-amber-800/40">
            <Percent className="w-4 h-4" />
          </div>
        </div>
        <div className="mt-3">
          <div className="flex items-baseline space-x-1.5">
            <h3 className="text-2xl font-extrabold text-amber-600 dark:text-amber-400 tabular-nums tracking-tight">
              %{marginPercent}
            </h3>
            <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${
              isHealthyMargin
                ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                : 'bg-amber-500/10 text-amber-600 dark:text-amber-400'
            }`}>
              {isHealthyMargin ? 'Hedefte' : 'Normal'}
            </span>
          </div>
          {/* Mini İlerleme Çubuğu */}
          <div className="w-full bg-slate-100 dark:bg-slate-800 h-1.5 rounded-full mt-2 overflow-hidden">
            <div
              className="bg-gradient-to-r from-amber-500 to-emerald-500 h-full rounded-full transition-all duration-500"
              style={{ width: `${Math.min(marginPercent * 4, 100)}%` }}
            />
          </div>
        </div>
      </div>

      {/* 6. Faturalanabilir & Yoldaki */}
      <div className="relative group bg-white dark:bg-[#0f172a] border border-slate-200/80 dark:border-white/10 rounded-2xl p-4 sm:p-4.5 shadow-xs hover:shadow-md transition-all duration-200 overflow-hidden">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
            Faturalanabilir
          </span>
          <div className="w-8 h-8 rounded-xl bg-sky-50 dark:bg-sky-950/60 flex items-center justify-center text-sky-600 dark:text-sky-400 border border-sky-200/50 dark:border-sky-800/40">
            <FileCheck2 className="w-4 h-4" />
          </div>
        </div>
        <div className="mt-3">
          <h3 className="text-xl font-bold text-slate-900 dark:text-white tabular-nums tracking-tight truncate">
            {formatNumber(stats.faturaKesilebilirCount)} Adet
          </h3>
          <p className="text-[11px] text-sky-700 dark:text-sky-400 mt-1 font-medium flex items-center">
            <Truck className="w-3 h-3 mr-1 inline shrink-0" />
            <span>{stats.yoldaCount} sefer yolda</span>
          </p>
        </div>
      </div>
    </div>
  );
}
