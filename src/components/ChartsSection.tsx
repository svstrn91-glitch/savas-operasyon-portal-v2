'use client';

import React from 'react';
import { normalizePersonnel } from '@/lib/utils';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
  PointElement,
  LineElement,
} from 'chart.js';
import { Bar, Doughnut } from 'react-chartjs-2';

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
  PointElement,
  LineElement
);

const PERSONNEL_PALETTE = [
  '#34CCFF', // Salke Cyan
  '#10B981', // Emerald
  '#F59E0B', // Amber
  '#0284C7', // Salke Ocean Blue
  '#38BDF8', // Sky
  '#EC4899', // Pink
  '#F97316', // Orange
  '#14B8A6', // Teal
  '#3B82F6', // Blue
  '#E11D48', // Rose
  '#84CC16', // Lime
  '#D946EF', // Fuchsia
];

const KNOWN_PERSONNEL_COLORS: Record<string, string> = {
  SAVAS: '#34CCFF',
  SENOL: '#10B981',
  ALI: '#F59E0B',
  CUNEYT: '#06B6D4',
  BERAT: '#0284C7',
  BETUL: '#EC4899',
  AYTEN: '#F97316',
  GOKHAN: '#14B8A6',
  MURAT: '#3B82F6',
  KADIR: '#E11D48',
};

interface ChartsSectionProps {
  monthlyData: { month: string; satis: number; kar: number; count: number }[];
  personnelData: { name: string; count: number; satis: number; kar: number }[];
  topCompanies: { name: string; count: number }[];
  topCompaniesByProfit?: { name: string; count: number; satis: number; kar: number; oran: number }[];
  topRoutes: { route: string; count: number }[];
  theme: 'light' | 'dark';
}

export default function ChartsSection({
  monthlyData,
  personnelData,
  topCompanies,
  topCompaniesByProfit = [],
  topRoutes,
  theme,
}: ChartsSectionProps) {
  const isDark = theme === 'dark';
  const textColor = isDark ? '#94adc4' : '#4e6780';
  const gridColor = isDark ? 'rgba(52, 204, 255, 0.07)' : 'rgba(24, 54, 80, 0.07)';

  // 1. Aylık Trend Verisi (Ciro vs Kâr)
  const monthlyChartData = {
    labels: monthlyData.map((d) => d.month),
    datasets: [
      {
        label: 'Ciro (Satış TL)',
        data: monthlyData.map((d) => d.satis),
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        backgroundColor: (context: any) => {
          const chart = context.chart;
          const { ctx, chartArea } = chart;
          if (!chartArea) return isDark ? 'rgba(52, 204, 255, 0.85)' : 'rgba(2, 132, 199, 0.85)';
          const gradient = ctx.createLinearGradient(0, chartArea.bottom, 0, chartArea.top);
          gradient.addColorStop(0, isDark ? 'rgba(52, 204, 255, 0.24)' : 'rgba(2, 132, 199, 0.25)');
          gradient.addColorStop(1, isDark ? 'rgba(52, 204, 255, 0.92)' : 'rgba(24, 54, 80, 0.92)');
          return gradient;
        },
        hoverBackgroundColor: isDark ? '#76d8ff' : '#0284c7',
        borderRadius: 8,
        yAxisID: 'y',
      },
      {
        label: 'Net Kâr (TL)',
        data: monthlyData.map((d) => d.kar),
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        backgroundColor: (context: any) => {
          const chart = context.chart;
          const { ctx, chartArea } = chart;
          if (!chartArea) return isDark ? 'rgba(16, 185, 129, 0.85)' : 'rgba(5, 150, 105, 0.85)';
          const gradient = ctx.createLinearGradient(0, chartArea.bottom, 0, chartArea.top);
          gradient.addColorStop(0, isDark ? 'rgba(16, 185, 129, 0.25)' : 'rgba(5, 150, 105, 0.25)');
          gradient.addColorStop(1, isDark ? 'rgba(16, 185, 129, 0.95)' : 'rgba(5, 150, 105, 0.95)');
          return gradient;
        },
        hoverBackgroundColor: isDark ? '#34d399' : '#10b981',
        borderRadius: 8,
        yAxisID: 'y',
      },
    ],
  };

  const monthlyChartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'top' as const,
        labels: {
          color: textColor,
          font: { size: 11, family: 'var(--font-sans), Inter, sans-serif' },
          usePointStyle: true,
          pointStyle: 'circle',
          boxWidth: 8,
        },
      },
      tooltip: {
        backgroundColor: isDark ? '#112233' : '#183650',
        titleColor: '#ffffff',
        bodyColor: '#f8fafc',
        borderColor: isDark ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.1)',
        borderWidth: 1,
        padding: 10,
        cornerRadius: 10,
        callbacks: {
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          label: (context: any) => {
            const val = context.parsed.y || 0;
            return `${context.dataset.label}: ₺${val.toLocaleString('tr-TR')}`;
          },
        },
      },
    },
    scales: {
      x: {
        grid: { display: false },
        ticks: { color: textColor, font: { size: 11 } },
      },
      y: {
        grid: { color: gridColor },
        ticks: {
          color: textColor,
          font: { size: 11 },
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          callback: (value: any) => `₺${(Number(value) / 1000000).toFixed(1)}M`,
        },
      },
    },
  };

  // 2. Operatör Renk Eşleştirmesi (İki grafikte de her personelin rengi birebir aynı olur)
  const personnelColorMap = React.useMemo(() => {
    const map: Record<string, string> = { ...KNOWN_PERSONNEL_COLORS };
    const usedColors = new Set(Object.values(map));
    const remainingPalette = PERSONNEL_PALETTE.filter((c) => !usedColors.has(c));
    let fallbackIdx = 0;

    personnelData.forEach((p) => {
      const key = normalizePersonnel(p.name);
      if (key && !map[key]) {
        const color =
          remainingPalette[fallbackIdx % (remainingPalette.length || 1)] ||
          PERSONNEL_PALETTE[fallbackIdx % PERSONNEL_PALETTE.length];
        map[key] = color;
        fallbackIdx++;
      }
    });

    return map;
  }, [personnelData]);

  const getPersonColor = (name: string) => {
    return personnelColorMap[normalizePersonnel(name)] || '#34CCFF';
  };

  // 2a. Operatör Performans Grafiği (Sevkiyat Adedi)
  const personnelTop8 = personnelData.slice(0, 8);
  const personnelChartData = {
    labels: personnelTop8.map((p) => (p.name.length > 10 ? p.name.slice(0, 9) + '...' : p.name)),
    datasets: [
      {
        label: 'Sevkiyat Adedi',
        data: personnelTop8.map((p) => p.count),
        backgroundColor: personnelTop8.map((p) => getPersonColor(p.name)),
        borderRadius: 8,
      },
    ],
  };

  const personnelChartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: isDark ? '#112233' : '#183650',
        titleColor: '#ffffff',
        bodyColor: '#f8fafc',
        borderColor: isDark ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.1)',
        borderWidth: 1,
        padding: 10,
        cornerRadius: 10,
        callbacks: {
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          title: (items: any) => {
            const idx = items[0]?.dataIndex;
            return personnelTop8[idx]?.name || '';
          },
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          label: (context: any) => `Sevkiyat: ${context.parsed.y} adet`,
        },
      },
    },
    scales: {
      x: {
        grid: { display: false },
        ticks: { color: textColor, font: { size: 11 } },
      },
      y: {
        grid: { color: gridColor },
        ticks: { color: textColor, font: { size: 11 } },
      },
    },
  };

  // 2b. Operatör Kârlılık Dağılımı Grafiği (Net Kâr TL'ye göre azalan sırada)
  const personnelSortedByProfit = [...personnelData]
    .sort((a, b) => b.kar - a.kar)
    .slice(0, 8);

  const personnelProfitChartData = {
    labels: personnelSortedByProfit.map((p) => (p.name.length > 10 ? p.name.slice(0, 9) + '...' : p.name)),
    datasets: [
      {
        label: 'Net Kâr (TL)',
        data: personnelSortedByProfit.map((p) => p.kar),
        backgroundColor: personnelSortedByProfit.map((p) => getPersonColor(p.name)),
        borderRadius: 8,
      },
    ],
  };

  const formatCurrency = (val: number) => {
    const sign = val < 0 ? '-' : '';
    const abs = Math.abs(val);
    return `${sign}₺${abs.toLocaleString('tr-TR')}`;
  };

  const personnelProfitChartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: isDark ? '#112233' : '#183650',
        titleColor: '#ffffff',
        bodyColor: '#f8fafc',
        borderColor: isDark ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.1)',
        borderWidth: 1,
        padding: 10,
        cornerRadius: 10,
        callbacks: {
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          title: (items: any) => {
            const idx = items[0]?.dataIndex;
            return personnelSortedByProfit[idx]?.name || '';
          },
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          label: (context: any) => {
            const idx = context.dataIndex;
            const item = personnelSortedByProfit[idx];
            const karVal = context.parsed.y || 0;
            const avgKar = item && item.count > 0 ? Math.round(karVal / item.count) : 0;
            return [
              `Toplam Net Kâr: ${formatCurrency(karVal)}`,
              `Ortalama İş Kârı: ${formatCurrency(avgKar)} (${item?.count || 0} sevkiyat)`,
            ];
          },
        },
      },
    },
    scales: {
      x: {
        grid: { display: false },
        ticks: { color: textColor, font: { size: 11 } },
      },
      y: {
        grid: { color: gridColor },
        ticks: {
          color: textColor,
          font: { size: 11 },
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          callback: (value: any) => {
            const num = Number(value);
            const sign = num < 0 ? '-' : '';
            const abs = Math.abs(num);
            if (abs >= 1_000_000) {
              return `${sign}₺${(abs / 1_000_000).toFixed(1)}M`;
            }
            if (abs >= 1_000) {
              return `${sign}₺${(abs / 1_000).toFixed(0)}K`;
            }
            return `${sign}₺${abs}`;
          },
        },
      },
    },
  };

  // 3. İlk 10 Müşteri (Sevkiyat Adedi - Yatay Çubuk)
  const topShipmentCompanies = topCompanies.slice(0, 10);
  const topCompaniesChartData = {
    labels: topShipmentCompanies.map((c) => (c.name.length > 20 ? c.name.slice(0, 18) + '...' : c.name)),
    datasets: [
      {
        label: 'Sevkiyat Sayısı',
        data: topShipmentCompanies.map((c) => c.count),
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        backgroundColor: (context: any) => {
          const chart = context.chart;
          const { ctx, chartArea } = chart;
          if (!chartArea) return isDark ? 'rgba(52, 204, 255, 0.85)' : 'rgba(2, 132, 199, 0.85)';
          const gradient = ctx.createLinearGradient(chartArea.left, 0, chartArea.right, 0);
          gradient.addColorStop(0, isDark ? 'rgba(52, 204, 255, 0.24)' : 'rgba(2, 132, 199, 0.25)');
          gradient.addColorStop(1, isDark ? 'rgba(52, 204, 255, 0.92)' : 'rgba(2, 132, 199, 0.92)');
          return gradient;
        },
        hoverBackgroundColor: isDark ? '#76d8ff' : '#0369a1',
        borderRadius: 8,
      },
    ],
  };

  const topCompaniesChartOptions = {
    indexAxis: 'y' as const,
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: isDark ? '#112233' : '#183650',
        titleColor: '#ffffff',
        bodyColor: '#f8fafc',
        borderColor: isDark ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.1)',
        borderWidth: 1,
        padding: 10,
        cornerRadius: 10,
        callbacks: {
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          title: (items: any) => {
            const idx = items[0]?.dataIndex;
            return topShipmentCompanies[idx]?.name || '';
          },
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          label: (context: any) => `Sevkiyat: ${context.parsed.x} adet`,
        },
      },
    },
    scales: {
      x: {
        grid: { color: gridColor },
        ticks: { color: textColor, font: { size: 11 } },
      },
      y: {
        grid: { display: false },
        ticks: { color: textColor, font: { size: 11 }, autoSkip: false },
      },
    },
  };

  // 3b. En Yüksek Net Kâr Sağlayan İlk 10 Müşteri (Net Kâr TL - Yatay Çubuk)
  const topProfitCompanies = (topCompaniesByProfit || []).slice(0, 10);

  const topCompaniesProfitChartData = {
    labels: topProfitCompanies.map((c) =>
      c.name.length > 20 ? c.name.slice(0, 18) + '...' : c.name
    ),
    datasets: [
      {
        label: 'Net Kâr (TL)',
        data: topProfitCompanies.map((c) => c.kar),
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        backgroundColor: (context: any) => {
          const chart = context.chart;
          const { ctx, chartArea } = chart;
          if (!chartArea) return isDark ? 'rgba(16, 185, 129, 0.85)' : 'rgba(5, 150, 105, 0.85)';
          const gradient = ctx.createLinearGradient(chartArea.left, 0, chartArea.right, 0);
          gradient.addColorStop(0, isDark ? 'rgba(16, 185, 129, 0.25)' : 'rgba(5, 150, 105, 0.25)');
          gradient.addColorStop(1, isDark ? 'rgba(16, 185, 129, 0.95)' : 'rgba(5, 150, 105, 0.95)');
          return gradient;
        },
        hoverBackgroundColor: isDark ? '#34d399' : '#10b981',
        borderRadius: 8,
      },
    ],
  };

  const topCompaniesProfitChartOptions = {
    indexAxis: 'y' as const,
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: isDark ? '#112233' : '#183650',
        titleColor: '#ffffff',
        bodyColor: '#f8fafc',
        borderColor: isDark ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.1)',
        borderWidth: 1,
        padding: 10,
        cornerRadius: 10,
        callbacks: {
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          title: (items: any) => {
            const idx = items[0]?.dataIndex;
            return topProfitCompanies[idx]?.name || '';
          },
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          label: (context: any) => {
            const idx = context.dataIndex;
            const comp = topProfitCompanies[idx];
            const karVal = context.parsed.x || 0;
            const satisVal = comp?.satis || 0;
            const margin = (comp?.oran || 0) * 100;
            return [
              `Toplam Net Kâr: ${formatCurrency(karVal)}`,
              `Ciro: ${formatCurrency(satisVal)} (${comp?.count || 0} sevkiyat)`,
              `Kâr Marjı: %${margin.toFixed(1)}`,
            ];
          },
        },
      },
    },
    scales: {
      x: {
        grid: { color: gridColor },
        ticks: {
          color: textColor,
          font: { size: 11 },
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          callback: (value: any) => {
            const num = Number(value);
            const sign = num < 0 ? '-' : '';
            const abs = Math.abs(num);
            if (abs >= 1_000_000) return `${sign}₺${(abs / 1_000_000).toFixed(1)}M`;
            if (abs >= 1_000) return `${sign}₺${(abs / 1_000).toFixed(0)}K`;
            return `${sign}₺${abs}`;
          },
        },
      },
      y: {
        grid: { display: false },
        ticks: { color: textColor, font: { size: 11 }, autoSkip: false },
      },
    },
  };

  // 4. Popüler Rotalar Halka Grafiği
  const routeChartData = {
    labels: topRoutes.slice(0, 5).map((r) => r.route),
    datasets: [
      {
        data: topRoutes.slice(0, 5).map((r) => r.count),
        backgroundColor: ['#34CCFF', '#10B981', '#F59E0B', '#0284C7', '#06B6D4'],
        borderWidth: 2,
        borderColor: isDark ? '#112233' : '#FFFFFF',
      },
    ],
  };

  const routeChartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'right' as const,
        labels: {
          color: textColor,
          font: { size: 11, family: 'var(--font-sans), Inter, sans-serif' },
          boxWidth: 10,
          usePointStyle: true,
          pointStyle: 'circle',
        },
      },
    },
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
      {/* 1. Aylık Ciro ve Kâr Grafiği (Geniş) */}
      <div className="lg:col-span-12 bg-white dark:bg-[#112233] border border-slate-200/80 dark:border-white/10 rounded-2xl p-4 sm:p-5 shadow-xs hover:shadow-md transition-shadow">
        <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-100 dark:border-slate-800/80">
          <div>
            <h4 className="text-sm font-bold text-slate-900 dark:text-white flex items-center">
              <span className="w-2 h-2 rounded-full bg-indigo-500 mr-2" />
              2026 Aylık Ciro ve Kârlılık Trendi
            </h4>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 font-medium">
              Ocak - Aralık dönemi satış cirosu ve net kâr karşılaştırması
            </p>
          </div>
        </div>
        <div className="h-64 sm:h-72">
          <Bar data={monthlyChartData} options={monthlyChartOptions} />
        </div>
      </div>

      {/* 2. Operatör Sevkiyat Dağılımı (Adet) */}
      <div className="lg:col-span-6 bg-white dark:bg-[#112233] border border-slate-200/80 dark:border-white/10 rounded-2xl p-4 sm:p-5 shadow-xs hover:shadow-md transition-shadow">
        <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-100 dark:border-slate-800/80">
          <div>
            <h4 className="text-sm font-bold text-slate-900 dark:text-white flex items-center">
              <span className="w-2 h-2 rounded-full bg-indigo-400 mr-2" />
              Operatör Sevkiyat Dağılımı (Adet)
            </h4>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 font-medium">
              Personel bazında tamamlanan toplam iş ve sevkiyat hacmi
            </p>
          </div>
        </div>
        <div className="h-64 sm:h-72">
          <Bar data={personnelChartData} options={personnelChartOptions} role="img" aria-label="Operatör Sevkiyat Dağılımı Grafiği" />
        </div>
      </div>

      {/* 2b. Operatör Kârlılık Dağılımı (Net Kâr TL) */}
      <div className="lg:col-span-6 bg-white dark:bg-[#112233] border border-slate-200/80 dark:border-white/10 rounded-2xl p-4 sm:p-5 shadow-xs hover:shadow-md transition-shadow">
        <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-100 dark:border-slate-800/80">
          <div>
            <h4 className="text-sm font-bold text-slate-900 dark:text-white flex items-center">
              <span className="w-2 h-2 rounded-full bg-emerald-500 mr-2" />
              Operatör Kârlılık Dağılımı (Net Kâr TL)
            </h4>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 font-medium">
              Personel bazında şirkete kazandırılan net kâr tutarı
            </p>
          </div>
        </div>
        <div className="h-64 sm:h-72">
          <Bar data={personnelProfitChartData} options={personnelProfitChartOptions} role="img" aria-label="Operatör Kârlılık Dağılımı Grafiği" />
        </div>
      </div>

      {/* 3. En Çok Sevkiyat Yapılan Müşteriler (Adet) */}
      <div className="lg:col-span-6 bg-white dark:bg-[#112233] border border-slate-200/80 dark:border-white/10 rounded-2xl p-4 sm:p-5 shadow-xs hover:shadow-md transition-shadow">
        <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-100 dark:border-slate-800/80">
          <div>
            <h4 className="text-sm font-bold text-slate-900 dark:text-white flex items-center">
              <span className="w-2 h-2 rounded-full bg-indigo-500 mr-2" />
              En Çok Sevkiyat Yapılan İlk 10 Müşteri (Adet)
            </h4>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 font-medium">
              Operasyon yoğunluğu ve sefer sayısına göre lider firmalar
            </p>
          </div>
        </div>
        <div className="h-80 sm:h-96">
          <Bar data={topCompaniesChartData} options={topCompaniesChartOptions} role="img" aria-label="En Çok Sevkiyat Yapılan Müşteriler Grafiği" />
        </div>
      </div>

      {/* 3b. En Yüksek Net Kâr Sağlayan İlk 10 Müşteri (Net Kâr TL) */}
      <div className="lg:col-span-6 bg-white dark:bg-[#112233] border border-slate-200/80 dark:border-white/10 rounded-2xl p-4 sm:p-5 shadow-xs hover:shadow-md transition-shadow">
        <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-100 dark:border-slate-800/80">
          <div>
            <h4 className="text-sm font-bold text-slate-900 dark:text-white flex items-center">
              <span className="w-2 h-2 rounded-full bg-emerald-500 mr-2" />
              En Yüksek Net Kâr Sağlayan İlk 10 Müşteri (TL)
            </h4>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 font-medium">
              Şirkete en yüksek toplam kârı kazandıran değerli müşteriler
            </p>
          </div>
        </div>
        <div className="h-80 sm:h-96">
          <Bar data={topCompaniesProfitChartData} options={topCompaniesProfitChartOptions} role="img" aria-label="En Yüksek Kâr Sağlayan Müşteriler Grafiği" />
        </div>
      </div>

      {/* 4. En Yoğun Güzergahlar */}
      <div className="lg:col-span-12 bg-white dark:bg-[#112233] border border-slate-200/80 dark:border-white/10 rounded-2xl p-4 sm:p-5 shadow-xs hover:shadow-md transition-shadow">
        <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-100 dark:border-slate-800/80">
          <div>
            <h4 className="text-sm font-bold text-slate-900 dark:text-white flex items-center">
              <span className="w-2 h-2 rounded-full bg-cyan-500 mr-2" />
              En Yoğun Sevkiyat Güzergahları
            </h4>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 font-medium">
              Alınan İl ➔ Teslim İl rota dağılımı
            </p>
          </div>
        </div>
        <div className="h-60 sm:h-64 flex items-center justify-center">
          <div className="w-full max-w-lg h-full">
            <Doughnut data={routeChartData} options={routeChartOptions} role="img" aria-label="En Yoğun Güzergahlar Grafiği" />
          </div>
        </div>
      </div>
    </div>
  );
}
