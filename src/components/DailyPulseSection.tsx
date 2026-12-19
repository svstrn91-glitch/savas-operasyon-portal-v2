'use client';

import React, { useMemo, useState } from 'react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  BarController,
  LineController,
  Filler,
  Tooltip,
  Legend,
  ChartData,
  ChartOptions,
  TooltipItem,
} from 'chart.js';
import { Chart } from 'react-chartjs-2';
import { Shipment } from '@/lib/types';
import { formatCurrency, formatNumber, getIstanbulDateString } from '@/lib/utils';
import {
  Activity,
  Calendar,
  Flame,
  Target,
  Pencil,
  Check,
  X,
  RotateCcw,
} from 'lucide-react';

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  BarController,
  LineController,
  Filler,
  Tooltip,
  Legend
);

const MONTH_NAMES = [
  'Ocak',
  'Şubat',
  'Mart',
  'Nisan',
  'Mayıs',
  'Haziran',
  'Temmuz',
  'Ağustos',
  'Eylül',
  'Ekim',
  'Kasım',
  'Aralık',
];

function getTargetStorageKey(ayNum: number): string {
  return `salke_monthly_profit_target_2026_${ayNum}`;
}

function readSavedTarget(ayNum: number): number | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(getTargetStorageKey(ayNum));
    if (!raw) return null;
    const parsed = Number(raw);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
  } catch {
    return null;
  }
}

interface DailyPulseSectionProps {
  selectedAy: string;
  shipments: Shipment[];
  previousMonthKar: number;
  previousMonthLabel?: string;
  averageMonthKar: number;
  theme: 'light' | 'dark';
}

export default function DailyPulseSection({
  selectedAy,
  shipments,
  previousMonthKar,
  previousMonthLabel,
  averageMonthKar,
  theme,
}: DailyPulseSectionProps) {
  const ayNum = Number(selectedAy);
  if (!Number.isInteger(ayNum) || ayNum < 1 || ayNum > 12) {
    return (
      <section className="bg-white dark:bg-[#112233] border border-slate-200/80 dark:border-white/10 rounded-2xl p-5 shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-center space-x-3">
          <div className="p-2.5 rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20 shrink-0">
            <Activity className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
              Günlük Operasyon Nabzı
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 font-medium">
              Günlük operasyon nabzı ve aylık hedef takibi için üstten belirli bir ay seçin.
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 w-fit">
          <Calendar className="w-3.5 h-3.5" />
          <span>Tüm Yıl Görünümü</span>
        </span>
      </section>
    );
  }

  return (
    <DailyPulseContent
      key={ayNum}
      ayNum={ayNum}
      shipments={shipments}
      previousMonthKar={previousMonthKar}
      previousMonthLabel={previousMonthLabel}
      averageMonthKar={averageMonthKar}
      theme={theme}
    />
  );
}

interface DailyPulseContentProps {
  ayNum: number;
  shipments: Shipment[];
  previousMonthKar: number;
  previousMonthLabel?: string;
  averageMonthKar: number;
  theme: 'light' | 'dark';
}

function DailyPulseContent({
  ayNum,
  shipments,
  previousMonthKar,
  previousMonthLabel,
  averageMonthKar,
  theme,
}: DailyPulseContentProps) {
  const isDark = theme === 'dark';
  const monthName = MONTH_NAMES[ayNum - 1];
  const monthPrefix = `2026-${String(ayNum).padStart(2, '0')}`;
  const daysInMonth = new Date(2026, ayNum, 0).getDate();

  const [savedTarget, setSavedTarget] = useState<number | null>(() => readSavedTarget(ayNum));
  const [isEditingTarget, setIsEditingTarget] = useState(false);
  const [targetInput, setTargetInput] = useState('');

  const defaultTarget = useMemo(() => {
    if (previousMonthKar > 0) return Math.round(previousMonthKar);
    if (averageMonthKar > 0) return Math.round(averageMonthKar);
    return 2_000_000;
  }, [previousMonthKar, averageMonthKar]);

  const activeTarget = savedTarget ?? defaultTarget;
  const isCustomTarget = savedTarget !== null;

  const {
    labels,
    dailyKar,
    dailyCounts,
    totalKar,
    totalCount,
    elapsedDays,
    avgDailyCount,
    avgDailyKar,
    peakDay,
    peakDayKar,
    peakDayCount,
  } = useMemo(() => {
    const karArr = new Array<number>(daysInMonth).fill(0);
    const countArr = new Array<number>(daysInMonth).fill(0);

    let sumKar = 0;
    let sumCount = 0;

    for (const s of shipments) {
      if (Number(s.ay) !== ayNum) continue;
      const karVal = Number(s.kar) || 0;
      sumKar += karVal;
      let day = 0;
      if (s.tarih && s.tarih.length >= 10) {
        const parts = s.tarih.slice(0, 10).split('-');
        if (parts.length === 3) {
          day = Number(parts[2]);
        }
      }
      if (Number.isInteger(day) && day >= 1 && day <= daysInMonth) {
        karArr[day - 1] += karVal;
        countArr[day - 1] += 1;
        sumCount += 1;
      }
    }

    const todayIso = getIstanbulDateString();
    let elapsed = daysInMonth;
    if (todayIso.startsWith(monthPrefix)) {
      const todayDay = Number(todayIso.slice(8, 10));
      if (Number.isInteger(todayDay) && todayDay >= 1) {
        elapsed = Math.min(todayDay, daysInMonth);
      }
    }

    let bestDay = 0;
    let bestKar = 0;
    let bestCount = 0;
    for (let i = 0; i < daysInMonth; i++) {
      if (
        countArr[i] > 0 &&
        (bestDay === 0 ||
          karArr[i] > bestKar ||
          (karArr[i] === bestKar && countArr[i] > bestCount))
      ) {
        bestDay = i + 1;
        bestKar = karArr[i];
        bestCount = countArr[i];
      }
    }

    return {
      labels: Array.from({ length: daysInMonth }, (_, i) => String(i + 1)),
      dailyKar: karArr,
      dailyCounts: countArr,
      totalKar: sumKar,
      totalCount: sumCount,
      elapsedDays: elapsed,
      avgDailyCount: elapsed > 0 ? sumCount / elapsed : 0,
      avgDailyKar: elapsed > 0 ? sumKar / elapsed : 0,
      peakDay: bestDay,
      peakDayKar: bestKar,
      peakDayCount: bestCount,
    };
  }, [shipments, ayNum, daysInMonth, monthPrefix]);

  const progressPct = activeTarget > 0 ? (totalKar / activeTarget) * 100 : 0;
  const clampedProgressPct = Math.min(Math.max(progressPct, 0), 100);
  const remaining = activeTarget - totalKar;
  const isTargetMet = remaining <= 0;

  const handleOpenEdit = () => {
    setTargetInput(String(Math.round(activeTarget)));
    setIsEditingTarget(true);
  };

  const handleSaveTarget = () => {
    const cleaned = targetInput.replace(/[^\d.,]/g, '').replace(/\./g, '').replace(',', '.');
    const parsed = Number(cleaned);
    if (!Number.isFinite(parsed) || parsed <= 0) return;
    const rounded = Math.round(parsed);
    setSavedTarget(rounded);
    setIsEditingTarget(false);
    try {
      window.localStorage.setItem(getTargetStorageKey(ayNum), String(rounded));
    } catch {
      // localStorage unavailable
    }
  };

  const handleResetTarget = () => {
    setSavedTarget(null);
    setIsEditingTarget(false);
    try {
      window.localStorage.removeItem(getTargetStorageKey(ayNum));
    } catch {
      // localStorage unavailable
    }
  };

  const textColor = isDark ? '#94adc4' : '#4e6780';
  const gridColor = isDark ? 'rgba(52, 204, 255, 0.07)' : 'rgba(24, 54, 80, 0.07)';

  const chartData: ChartData<'bar' | 'line', number[], string> = useMemo(
    () => ({
      labels,
      datasets: [
        {
          type: 'bar',
          label: 'Günlük Net Kâr (TL)',
          data: dailyKar,
          yAxisID: 'y',
          backgroundColor: dailyKar.map((v) =>
            v < 0
              ? isDark
                ? 'rgba(244, 63, 94, 0.78)'
                : 'rgba(225, 29, 72, 0.82)'
              : isDark
                ? 'rgba(16, 185, 129, 0.76)'
                : 'rgba(5, 150, 105, 0.8)'
          ),
          hoverBackgroundColor: dailyKar.map((v) =>
            v < 0
              ? isDark
                ? '#fb7185'
                : '#be123c'
              : isDark
                ? '#34d399'
                : '#047857'
          ),
          borderRadius: 5,
          maxBarThickness: 20,
          order: 2,
        },
        {
          type: 'line',
          label: 'Sevkiyat Adedi',
          data: dailyCounts,
          yAxisID: 'y1',
          borderColor: isDark ? '#34ccff' : '#0284c7',
          backgroundColor: isDark
            ? 'rgba(52, 204, 255, 0.14)'
            : 'rgba(2, 132, 199, 0.12)',
          pointBackgroundColor: isDark ? '#34ccff' : '#0284c7',
          pointBorderColor: isDark ? '#112233' : '#ffffff',
          pointBorderWidth: 1.5,
          pointRadius: 3,
          pointHoverRadius: 5,
          borderWidth: 2.25,
          tension: 0.35,
          fill: false,
          order: 1,
        },
      ],
    }),
    [labels, dailyKar, dailyCounts, isDark]
  );

  const chartOptions: ChartOptions<'bar' | 'line'> = useMemo(
    () => ({
      responsive: true,
      maintainAspectRatio: false,
      interaction: {
        mode: 'index',
        intersect: false,
      },
      plugins: {
        legend: {
          display: true,
          position: 'top',
          align: 'end',
          labels: {
            color: textColor,
            usePointStyle: true,
            pointStyle: 'circle',
            boxWidth: 8,
            boxHeight: 8,
            font: { size: 11, weight: 'bold' },
          },
        },
        tooltip: {
          backgroundColor: isDark ? 'rgba(17, 34, 51, 0.96)' : 'rgba(255, 255, 255, 0.96)',
          titleColor: isDark ? '#f8fafc' : '#183650',
          bodyColor: isDark ? '#cbd5e1' : '#334155',
          borderColor: isDark ? 'rgba(52, 204, 255, 0.18)' : 'rgba(24, 54, 80, 0.12)',
          borderWidth: 1,
          padding: 10,
          cornerRadius: 10,
          callbacks: {
            title: (items: TooltipItem<'bar' | 'line'>[]) => {
              const dayStr = items[0]?.label ?? '';
              return `${dayStr} ${monthName} 2026`;
            },
            label: (ctx: TooltipItem<'bar' | 'line'>) => {
              const val = Number(ctx.parsed.y) || 0;
              if (ctx.dataset.yAxisID === 'y1') {
                return ` ${ctx.dataset.label}: ${formatNumber(val)} adet`;
              }
              return ` ${ctx.dataset.label}: ${formatCurrency(val)}`;
            },
          },
        },
      },
      scales: {
        x: {
          grid: { display: false },
          ticks: {
            color: textColor,
            font: { size: 10 },
          },
        },
        y: {
          type: 'linear',
          position: 'left',
          beginAtZero: true,
          grid: { color: gridColor },
          ticks: {
            color: textColor,
            font: { size: 10 },
            callback: (value) => {
              const num = Number(value) || 0;
              const abs = Math.abs(num);
              const sign = num < 0 ? '-' : '';
              if (abs >= 1_000_000) return `${sign}${(abs / 1_000_000).toLocaleString('tr-TR', { maximumFractionDigits: 1 })}M`;
              if (abs >= 1_000) return `${sign}${Math.round(abs / 1_000)}B`;
              return String(num);
            },
          },
        },
        y1: {
          type: 'linear',
          position: 'right',
          beginAtZero: true,
          grid: { drawOnChartArea: false },
          ticks: {
            color: isDark ? '#34ccff' : '#0284c7',
            font: { size: 10, weight: 'bold' },
            precision: 0,
          },
        },
      },
    }),
    [isDark, textColor, gridColor, monthName]
  );

  return (
    <section className="bg-white dark:bg-[#112233] border border-slate-200/80 dark:border-white/10 rounded-2xl p-4 sm:p-5 shadow-xs space-y-4 transition-colors">
      {/* Üst Başlık ve Özet Hapları */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div className="flex items-center space-x-3">
          <div className="p-2.5 rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20 shrink-0">
            <Activity className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <span>Günlük Operasyon Nabzı</span>
              <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20">
                {monthName} 2026
              </span>
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 font-medium">
              {elapsedDays} günlük tempo üzerinden hesaplanan net kâr ve sevkiyat akışı ({formatNumber(totalCount)} kayıt)
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/70 dark:border-white/10">
            <span className="block text-[10px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide">
              Günlük Ort. Sevkiyat
            </span>
            <span className="text-xs sm:text-sm font-extrabold text-indigo-600 dark:text-indigo-400 tabular-nums">
              {avgDailyCount.toLocaleString('tr-TR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} iş / gün
            </span>
          </div>

          <div className="px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/70 dark:border-white/10">
            <span className="block text-[10px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide">
              Günlük Ort. Net Kâr
            </span>
            <span className="text-xs sm:text-sm font-extrabold text-emerald-600 dark:text-emerald-400 tabular-nums">
              {formatCurrency(avgDailyKar)}
            </span>
          </div>

          <div className="px-3 py-1.5 rounded-xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200/70 dark:border-amber-800/40">
            <span className="text-[10px] font-semibold text-amber-700 dark:text-amber-400 uppercase tracking-wide flex items-center gap-1">
              <Flame className="w-3 h-3" />
              <span>En Kârlı Gün</span>
            </span>
            <span className="text-xs sm:text-sm font-extrabold text-amber-700 dark:text-amber-300 tabular-nums">
              {peakDay > 0
                ? `${peakDay} ${monthName} (${formatCurrency(peakDayKar)} · ${peakDayCount} iş)`
                : 'Henüz kayıt yok'}
            </span>
          </div>
        </div>
      </div>

      {/* Aylık Net Kâr Hedefi İlerleme Çubuğu */}
      <div className="rounded-xl bg-slate-50/90 dark:bg-[#0b1622]/70 border border-slate-200/70 dark:border-white/10 p-3.5 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Target className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span className="text-xs font-bold text-slate-800 dark:text-slate-100">
              Aylık Net Kâr Hedefi
            </span>
            <span className="text-[10px] font-medium text-slate-500 dark:text-slate-400 hidden sm:inline">
              ({isCustomTarget
                ? 'Özel hedef'
                : previousMonthKar > 0
                  ? `${previousMonthLabel || 'Önceki ay'} net kârı baz alındı`
                  : averageMonthKar > 0
                    ? 'Aylık ortalama net kâr baz alındı'
                    : 'Varsayılan hedef'})
            </span>
          </div>

          {!isEditingTarget ? (
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-extrabold tabular-nums text-slate-900 dark:text-white">
                {formatCurrency(totalKar)}
                <span className="font-medium text-slate-400 mx-1">/</span>
                <span className="text-emerald-600 dark:text-emerald-400">
                  {formatCurrency(activeTarget)}
                </span>
              </span>
              <button
                type="button"
                onClick={handleOpenEdit}
                title="Aylık net kâr hedefini düzenle"
                className="inline-flex items-center gap-1 px-2 py-1 text-[10px] font-bold rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:text-emerald-600 dark:hover:text-emerald-400 hover:border-emerald-400/50 transition-colors cursor-pointer"
              >
                <Pencil className="w-3 h-3" />
                <span>Hedefi Düzenle</span>
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-1.5 flex-wrap">
              <input
                type="text"
                inputMode="numeric"
                value={targetInput}
                onChange={(e) => setTargetInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleSaveTarget();
                  if (e.key === 'Escape') setIsEditingTarget(false);
                }}
                placeholder="Örn: 2500000"
                className="w-36 px-2.5 py-1 text-xs font-bold tabular-nums rounded-lg border border-emerald-400 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
              />
              <button
                type="button"
                onClick={handleSaveTarget}
                title="Kaydet"
                className="p-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white transition-colors cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" />
              </button>
              {isCustomTarget && (
                <button
                  type="button"
                  onClick={handleResetTarget}
                  title="Otomatik hedefe sıfırla"
                  className="p-1.5 rounded-lg bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              )}
              <button
                type="button"
                onClick={() => setIsEditingTarget(false)}
                title="İptal"
                className="p-1.5 rounded-lg bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 transition-colors cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>

        <div className="w-full h-2.5 rounded-full bg-slate-200/80 dark:bg-slate-800 overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-500 ${
              isTargetMet
                ? 'bg-gradient-to-r from-emerald-500 to-teal-400'
                : 'bg-gradient-to-r from-emerald-500 via-teal-500 to-indigo-500'
            }`}
            style={{ width: `${clampedProgressPct}%` }}
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-medium">
          <span className="font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
            %{progressPct.toLocaleString('tr-TR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} tamamlandı
          </span>
          <span className="text-slate-500 dark:text-slate-400 tabular-nums">
            {isTargetMet
              ? `Hedef ${formatCurrency(Math.abs(remaining))} aşıldı 🎉`
              : `Kalan: ${formatCurrency(remaining)}`}
          </span>
        </div>
      </div>

      {/* Günlük Karma Grafik: Net Kâr (Bar) + Sevkiyat Adedi (Line) */}
      <div className="h-64 sm:h-72 w-full">
        <Chart type="bar" data={chartData} options={chartOptions} />
      </div>
    </section>
  );
}
