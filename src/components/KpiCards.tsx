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
} from 'lucide-react';

interface KpiCardsProps {
  stats: DashboardStats;
}

export default function KpiCards({ stats }: KpiCardsProps) {
  const marginPercent = (stats.averageMargin * 100).toFixed(1);

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3.5">
      {/* 1. Toplam Sevkiyat */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-sm hover:shadow-md transition-shadow">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Toplam Sevkiyat
          </span>
          <div className="w-8 h-8 rounded-xl bg-blue-50 dark:bg-blue-950/60 flex items-center justify-center text-blue-600 dark:text-blue-400">
            <PackageCheck className="w-4 h-4" />
          </div>
        </div>
        <div className="mt-2">
          <h3 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
            {formatNumber(stats.totalCount)}
          </h3>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
            İşlem gören kayıt
          </p>
        </div>
      </div>

      {/* 2. Toplam Ciro (Satış) */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-sm hover:shadow-md transition-shadow">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Toplam Ciro (Satış)
          </span>
          <div className="w-8 h-8 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 flex items-center justify-center text-indigo-600 dark:text-indigo-400">
            <TrendingUp className="w-4 h-4" />
          </div>
        </div>
        <div className="mt-2">
          <h3 className="text-lg sm:text-xl font-bold text-indigo-600 dark:text-indigo-400 truncate">
            {formatCurrency(stats.totalSatis)}
          </h3>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
            Faturalandırılan tutar
          </p>
        </div>
      </div>

      {/* 3. Toplam Maliyet (Alış) */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-sm hover:shadow-md transition-shadow">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Toplam Maliyet (Alış)
          </span>
          <div className="w-8 h-8 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-600 dark:text-slate-400">
            <Receipt className="w-4 h-4" />
          </div>
        </div>
        <div className="mt-2">
          <h3 className="text-lg sm:text-xl font-bold text-slate-800 dark:text-slate-200 truncate">
            {formatCurrency(stats.totalAlis)}
          </h3>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
            Taşıyıcı / nakliyeci maliyeti
          </p>
        </div>
      </div>

      {/* 4. Net Kâr */}
      <div className="bg-white dark:bg-slate-900 border border-emerald-200 dark:border-emerald-800/60 rounded-2xl p-4 shadow-sm hover:shadow-md transition-shadow bg-gradient-to-br from-white to-emerald-50/20 dark:from-slate-900 dark:to-emerald-950/20">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
            Net Kâr
          </span>
          <div className="w-8 h-8 rounded-xl bg-emerald-100 dark:bg-emerald-950/80 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
            <TrendingUp className="w-4 h-4" />
          </div>
        </div>
        <div className="mt-2">
          <h3 className="text-lg sm:text-xl font-bold text-emerald-600 dark:text-emerald-400 truncate">
            {formatCurrency(stats.totalKar)}
          </h3>
          <p className="text-[11px] text-emerald-700 dark:text-emerald-400 mt-0.5 font-medium">
            Komisyonlar düşülmüş
          </p>
        </div>
      </div>

      {/* 5. Kâr Marjı % */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-sm hover:shadow-md transition-shadow">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Kâr Marjı
          </span>
          <div className="w-8 h-8 rounded-xl bg-amber-50 dark:bg-amber-950/60 flex items-center justify-center text-amber-600 dark:text-amber-400">
            <Percent className="w-4 h-4" />
          </div>
        </div>
        <div className="mt-2">
          <h3 className="text-xl sm:text-2xl font-bold text-amber-600 dark:text-amber-400">
            %{marginPercent}
          </h3>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
            Ortalama kârlılık oranı
          </p>
        </div>
      </div>

      {/* 6. Fatura Kesilebilir & Yoldaki */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-sm hover:shadow-md transition-shadow">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Faturalanabilir
          </span>
          <div className="w-8 h-8 rounded-xl bg-cyan-50 dark:bg-cyan-950/60 flex items-center justify-center text-cyan-600 dark:text-cyan-400">
            <FileCheck2 className="w-4 h-4" />
          </div>
        </div>
        <div className="mt-2">
          <h3 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white truncate">
            {formatNumber(stats.faturaKesilebilirCount)} Adet
          </h3>
          <p className="text-[11px] text-cyan-700 dark:text-cyan-400 mt-0.5 font-medium flex items-center">
            <Truck className="w-3 h-3 mr-1 inline" /> {stats.yoldaCount} yolda
          </p>
        </div>
      </div>
    </div>
  );
}
