'use client';

import React from 'react';
import { DashboardStats, PreviousMonthStats } from '@/lib/types';
import { formatCurrency, formatNumber } from '@/lib/utils';
import {
  PackageCheck,
  TrendingUp,
  TrendingDown,
  Minus,
  Receipt,
  FileCheck2,
  Percent,
  Truck,
  ArrowUpRight,
} from 'lucide-react';

interface KpiCardsProps {
  stats: DashboardStats;
  previousMonthStats?: PreviousMonthStats | null;
}

function calcPercentDelta(current: number, previous: number): number | null {
  if (!Number.isFinite(previous) || previous <= 0) return null;
  return ((current - previous) / previous) * 100;
}

function formatSignedTurkish(value: number, decimals = 1): string {
  const rounded = Number(value.toFixed(decimals));
  const absFormatted = Math.abs(rounded).toLocaleString('tr-TR', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
  if (rounded > 0) return `+${absFormatted}`;
  if (rounded < 0) return `-${absFormatted}`;
  return absFormatted;
}

interface TrendBadgeProps {
  delta: number | null;
  suffix?: string;
  neutral?: boolean;
  tooltip?: string;
}

function TrendBadge({ delta, suffix = '%', neutral = false, tooltip }: TrendBadgeProps) {
  if (delta === null || !Number.isFinite(delta)) return null;

  const isFlat = Math.abs(delta) < 0.05;
  const isPositive = delta > 0;

  let colorClass = 'bg-slate-100 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300';
  if (!neutral && !isFlat) {
    colorClass = isPositive
      ? 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-400'
      : 'bg-rose-500/12 text-rose-700 dark:text-rose-400';
  }

  const formatted =
    suffix === '%'
      ? `${isPositive ? '+' : delta < 0 ? '-' : ''}%${Math.abs(Number(delta.toFixed(1))).toLocaleString('tr-TR', {
          minimumFractionDigits: 1,
          maximumFractionDigits: 1,
        })}`
      : `${formatSignedTurkish(delta, 1)} ${suffix}`;

  return (
    <span
      title={tooltip}
      className={`inline-flex items-center gap-0.5 text-[10px] font-bold px-1.5 py-0.5 rounded-full tabular-nums whitespace-nowrap ${colorClass}`}
    >
      {isFlat ? (
        <Minus className="w-2.5 h-2.5 shrink-0" />
      ) : isPositive ? (
        <TrendingUp className="w-2.5 h-2.5 shrink-0" />
      ) : (
        <TrendingDown className="w-2.5 h-2.5 shrink-0" />
      )}
      <span>{formatted}</span>
    </span>
  );
}

export default function KpiCards({ stats, previousMonthStats = null }: KpiCardsProps) {
  const marginPercent = Number((stats.averageMargin * 100).toFixed(1));
  const isHealthyMargin = marginPercent >= 12;
  const avgKarPerShipment = stats.totalCount > 0 ? stats.totalKar / stats.totalCount : 0;

  const countDelta = previousMonthStats
    ? calcPercentDelta(stats.totalCount, previousMonthStats.totalCount)
    : null;
  const satisDelta = previousMonthStats
    ? calcPercentDelta(stats.totalSatis, previousMonthStats.totalSatis)
    : null;
  const alisDelta = previousMonthStats
    ? calcPercentDelta(stats.totalAlis, previousMonthStats.totalAlis)
    : null;
  const karDelta = previousMonthStats
    ? calcPercentDelta(stats.totalKar, previousMonthStats.totalKar)
    : null;
  const marginPointDelta =
    previousMonthStats && previousMonthStats.totalAlis > 0
      ? (stats.averageMargin - previousMonthStats.averageMargin) * 100
      : null;

  const prevLabel = previousMonthStats?.monthLabel ?? 'Önceki ay';

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3.5 sm:gap-4">
      {/* 1. Toplam Sevkiyat */}
      <div className="relative group bg-white dark:bg-[#112233] border border-slate-200/80 dark:border-white/10 rounded-2xl p-4 sm:p-4.5 shadow-xs hover:shadow-md transition-all duration-200 overflow-hidden">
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
          <div className="mt-1.5 flex items-center flex-wrap gap-1.5 text-[11px] text-slate-500 dark:text-slate-400 font-medium">
            {countDelta !== null ? (
              <>
                <TrendBadge
                  delta={countDelta}
                  tooltip={`${prevLabel}: ${formatNumber(previousMonthStats!.totalCount)} sevkiyat`}
                />
                <span className="text-[10px] truncate">{prevLabel} göre</span>
              </>
            ) : (
              <span>İşlem gören kayıt</span>
            )}
          </div>
        </div>
      </div>

      {/* 2. Toplam Ciro (Satış) */}
      <div className="relative group bg-white dark:bg-[#112233] border border-indigo-200/60 dark:border-indigo-500/25 rounded-2xl p-4 sm:p-4.5 shadow-xs hover:shadow-md transition-all duration-200 overflow-hidden bg-gradient-to-br from-white to-indigo-50/30 dark:from-[#112233] dark:to-indigo-950/20">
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
          <div className="mt-1.5 flex items-center flex-wrap gap-1.5 text-[11px] text-indigo-700/80 dark:text-indigo-300/70 font-medium">
            {satisDelta !== null ? (
              <>
                <TrendBadge
                  delta={satisDelta}
                  tooltip={`${prevLabel}: ${formatCurrency(previousMonthStats!.totalSatis)}`}
                />
                <span className="text-[10px] truncate">{prevLabel} göre</span>
              </>
            ) : (
              <span>Faturalandırılan tutar</span>
            )}
          </div>
        </div>
      </div>

      {/* 3. Toplam Maliyet (Alış) */}
      <div className="relative group bg-white dark:bg-[#112233] border border-slate-200/80 dark:border-white/10 rounded-2xl p-4 sm:p-4.5 shadow-xs hover:shadow-md transition-all duration-200 overflow-hidden">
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
          <div className="mt-1.5 flex items-center flex-wrap gap-1.5 text-[11px] text-slate-500 dark:text-slate-400 font-medium">
            {alisDelta !== null ? (
              <>
                <TrendBadge
                  delta={alisDelta}
                  neutral
                  tooltip={`${prevLabel}: ${formatCurrency(previousMonthStats!.totalAlis)}`}
                />
                <span className="text-[10px] truncate">{prevLabel} göre</span>
              </>
            ) : (
              <span>Taşıyıcı / nakliyeci maliyeti</span>
            )}
          </div>
        </div>
      </div>

      {/* 4. Net Kâr (Zümrüt Yeşil Vurgulu) */}
      <div className="relative group bg-white dark:bg-[#112233] border border-emerald-300/80 dark:border-emerald-500/30 rounded-2xl p-4 sm:p-4.5 shadow-xs hover:shadow-md transition-all duration-200 overflow-hidden bg-gradient-to-br from-emerald-50/40 via-white to-emerald-50/20 dark:from-emerald-950/25 dark:via-[#112233] dark:to-emerald-950/15">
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
          <div className="mt-1.5 flex items-center flex-wrap gap-1.5 text-[11px] text-emerald-700 dark:text-emerald-400 font-medium">
            {karDelta !== null && (
              <TrendBadge
                delta={karDelta}
                tooltip={`${prevLabel}: ${formatCurrency(previousMonthStats!.totalKar)}`}
              />
            )}
            <span className="text-[10px] font-semibold tabular-nums truncate">
              Ort. {formatCurrency(avgKarPerShipment)} / iş
            </span>
          </div>
        </div>
      </div>

      {/* 5. Kâr Marjı % (İbre / İlerleme Çubuklu) */}
      <div className="relative group bg-white dark:bg-[#112233] border border-slate-200/80 dark:border-white/10 rounded-2xl p-4 sm:p-4.5 shadow-xs hover:shadow-md transition-all duration-200 overflow-hidden">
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
              %{marginPercent.toLocaleString('tr-TR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}
            </h3>
            <span
              className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${
                isHealthyMargin
                  ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                  : 'bg-amber-500/10 text-amber-600 dark:text-amber-400'
              }`}
            >
              {isHealthyMargin ? 'Hedefte' : 'Normal'}
            </span>
          </div>
          {/* Mini İlerleme Çubuğu */}
          <div className="w-full bg-slate-100 dark:bg-slate-800 h-1.5 rounded-full mt-2 overflow-hidden">
            <div
              className="bg-gradient-to-r from-amber-500 to-emerald-500 h-full rounded-full transition-all duration-500"
              style={{ width: `${Math.min(Math.max(marginPercent * 4, 0), 100)}%` }}
            />
          </div>
          {marginPointDelta !== null && (
            <div className="mt-1.5 flex items-center gap-1.5 text-[10px] text-slate-500 dark:text-slate-400 font-medium">
              <TrendBadge
                delta={marginPointDelta}
                suffix="puan"
                tooltip={`${prevLabel}: %${(previousMonthStats!.averageMargin * 100).toLocaleString('tr-TR', {
                  minimumFractionDigits: 1,
                  maximumFractionDigits: 1,
                })}`}
              />
              <span className="truncate">{prevLabel} göre</span>
            </div>
          )}
        </div>
      </div>

      {/* 6. Faturalanabilir & Yoldaki */}
      <div className="relative group bg-white dark:bg-[#112233] border border-slate-200/80 dark:border-white/10 rounded-2xl p-4 sm:p-4.5 shadow-xs hover:shadow-md transition-all duration-200 overflow-hidden">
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
          <p className="text-[11px] text-sky-700 dark:text-sky-400 mt-1 font-semibold tabular-nums truncate">
            {formatCurrency(stats.faturaKesilebilirTutar)}
          </p>
          <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5 font-medium flex items-center">
            <Truck className="w-3 h-3 mr-1 inline shrink-0" />
            <span>{stats.yoldaCount} yolda</span>
          </p>
        </div>
      </div>
    </div>
  );
}
