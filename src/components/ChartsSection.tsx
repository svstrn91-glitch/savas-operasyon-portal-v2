'use client';

import React from 'react';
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

interface ChartsSectionProps {
  monthlyData: { month: string; satis: number; kar: number; count: number }[];
  personnelData: { name: string; count: number; satis: number; kar: number }[];
  topCompanies: { name: string; count: number }[];
  topRoutes: { route: string; count: number }[];
  theme: 'light' | 'dark';
}

export default function ChartsSection({
  monthlyData,
  personnelData,
  topCompanies,
  topRoutes,
  theme,
}: ChartsSectionProps) {
  const isDark = theme === 'dark';
  const textColor = isDark ? '#94A3B8' : '#64748B';
  const gridColor = isDark ? 'rgba(51, 65, 85, 0.4)' : 'rgba(226, 232, 240, 0.8)';

  // 1. Aylık Trend Verisi (Ciro vs Kâr)
  const monthlyChartData = {
    labels: monthlyData.map((d) => d.month),
    datasets: [
      {
        label: 'Ciro (Satış TL)',
        data: monthlyData.map((d) => d.satis),
        backgroundColor: 'rgba(59, 130, 246, 0.85)',
        borderRadius: 6,
        yAxisID: 'y',
      },
      {
        label: 'Net Kâr (TL)',
        data: monthlyData.map((d) => d.kar),
        backgroundColor: 'rgba(16, 185, 129, 0.85)',
        borderRadius: 6,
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
        labels: { color: textColor, font: { size: 11 } },
      },
      tooltip: {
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
        grid: { color: gridColor },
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

  // 2. Operatör Performans Grafiği
  const personnelChartData = {
    labels: personnelData.slice(0, 8).map((p) => p.name),
    datasets: [
      {
        label: 'Sevkiyat Adedi',
        data: personnelData.slice(0, 8).map((p) => p.count),
        backgroundColor: [
          '#2563EB',
          '#059669',
          '#D97706',
          '#DC2626',
          '#0891B2',
          '#4F46E5',
          '#7C3AED',
          '#16A34A',
        ],
        borderRadius: 6,
      },
    ],
  };

  const personnelChartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        callbacks: {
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

  // 3. İlk 7 Müşteri (Yatay Çubuk)
  const topCompaniesChartData = {
    labels: topCompanies.slice(0, 7).map((c) => (c.name.length > 20 ? c.name.slice(0, 18) + '...' : c.name)),
    datasets: [
      {
        label: 'Sevkiyat Sayısı',
        data: topCompanies.slice(0, 7).map((c) => c.count),
        backgroundColor: 'rgba(99, 102, 241, 0.85)',
        borderRadius: 6,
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
        callbacks: {
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          title: (items: any) => {
            const idx = items[0]?.dataIndex;
            return topCompanies[idx]?.name || '';
          },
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
        ticks: { color: textColor, font: { size: 11 } },
      },
    },
  };

  // 4. Popüler Rotalar Halka Grafiği
  const routeChartData = {
    labels: topRoutes.slice(0, 5).map((r) => r.route),
    datasets: [
      {
        data: topRoutes.slice(0, 5).map((r) => r.count),
        backgroundColor: ['#3B82F6', '#10B981', '#F59E0B', '#8B5CF6', '#EC4899'],
        borderWidth: 2,
        borderColor: isDark ? '#0F172A' : '#FFFFFF',
      },
    ],
  };

  const routeChartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'right' as const,
        labels: { color: textColor, font: { size: 10 }, boxWidth: 12 },
      },
    },
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
      {/* 1. Aylık Ciro ve Kâr Grafiği (Geniş) */}
      <div className="lg:col-span-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-sm">
        <div className="flex items-center justify-between mb-3">
          <div>
            <h4 className="text-sm font-semibold text-slate-900 dark:text-white">
              2026 Aylık Ciro ve Kârlılık Trendi
            </h4>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Ocak - Kasım dönemi satış cirosu ve net kâr karşılaştırması
            </p>
          </div>
        </div>
        <div className="h-64 sm:h-72">
          <Bar data={monthlyChartData} options={monthlyChartOptions} />
        </div>
      </div>

      {/* 2. Operatör Sevkiyat Dağılımı */}
      <div className="lg:col-span-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-sm">
        <div className="flex items-center justify-between mb-3">
          <div>
            <h4 className="text-sm font-semibold text-slate-900 dark:text-white">
              Operatör Sevkiyat Dağılımı
            </h4>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Personel bazında tamamlanan iş adedi
            </p>
          </div>
        </div>
        <div className="h-64 sm:h-72">
          <Bar data={personnelChartData} options={personnelChartOptions} />
        </div>
      </div>

      {/* 3. En Çok Sevkiyat Yapılan Müşteriler */}
      <div className="lg:col-span-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-sm">
        <div className="flex items-center justify-between mb-3">
          <div>
            <h4 className="text-sm font-semibold text-slate-900 dark:text-white">
              En Çok Sevkiyat Yapılan İlk 7 Müşteri
            </h4>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Operasyon yoğunluğuna göre lider firmalar
            </p>
          </div>
        </div>
        <div className="h-56">
          <Bar data={topCompaniesChartData} options={topCompaniesChartOptions} />
        </div>
      </div>

      {/* 4. En Yoğun Güzergahlar */}
      <div className="lg:col-span-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-sm">
        <div className="flex items-center justify-between mb-3">
          <div>
            <h4 className="text-sm font-semibold text-slate-900 dark:text-white">
              En Yoğun Sevkiyat Güzergahları
            </h4>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Alınan İl ➔ Teslim İl rota dağılımı
            </p>
          </div>
        </div>
        <div className="h-56">
          <Doughnut data={routeChartData} options={routeChartOptions} />
        </div>
      </div>
    </div>
  );
}
