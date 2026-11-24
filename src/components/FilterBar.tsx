'use client';

import React, { useState } from 'react';
import { FilterState, User } from '@/lib/types';
import {
  Search,
  Filter,
  RotateCcw,
  Building2,
  UserCheck,
  Calendar,
  CheckCircle2,
  ChevronDown,
  MapPin,
  AlertTriangle,
} from 'lucide-react';

interface FilterBarProps {
  filters: FilterState;
  onFilterChange: (newFilters: Partial<FilterState>) => void;
  onResetFilters: () => void;
  personnelList: string[];
  companiesList: string[];
  citiesList: string[];
  currentUser: User | null;
  totalFilteredCount: number;
}

export default function FilterBar({
  filters,
  onFilterChange,
  onResetFilters,
  personnelList,
  companiesList,
  citiesList,
  currentUser,
  totalFilteredCount,
}: FilterBarProps) {
  const [isAdvancedOpen, setIsAdvancedOpen] = useState(false);

  const statuses = [
    'TÜMÜ',
    'FATURA KESİLEBİLİR',
    'YOLDA',
    'TESLİM EDİLDİ',
    'YÜKLEME YERİNDE',
    'BEKLESİN FATURASI',
  ];

  const dateOptions: { label: string; value: FilterState['tarihAraligi'] }[] = [
    { label: 'Tüm Zamanlar', value: 'all' },
    { label: 'Bugün', value: 'today' },
    { label: 'Bu Hafta', value: 'week' },
    { label: 'Bu Ay', value: 'month' },
    { label: 'Özel Tarih', value: 'custom' },
  ];

  const hasActiveFilters =
    (filters.ay && filters.ay !== '11') ||
    (filters.personel && filters.personel !== 'TÜMÜ') ||
    (filters.firma && filters.firma !== 'TÜMÜ') ||
    (filters.durum && filters.durum !== 'TÜMÜ') ||
    (filters.alinanIl && filters.alinanIl !== 'TÜMÜ') ||
    (filters.teslimIl && filters.teslimIl !== 'TÜMÜ') ||
    filters.tarihAraligi !== 'all' ||
    Boolean(filters.searchQuery) ||
    Boolean(filters.onlyRisky);

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-sm space-y-3 transition-colors">
      {/* 1. Satır: Hızlı Arama ve Ana Filtreler */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-center">
        {/* Canlı Arama Input */}
        <div className="lg:col-span-3 relative">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={filters.searchQuery}
            onChange={(e) => onFilterChange({ searchQuery: e.target.value })}
            placeholder="Plaka, sürücü, firma ara..."
            className="w-full pl-9 pr-4 py-2 text-xs sm:text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all"
          />
          {filters.searchQuery && (
            <button
              onClick={() => onFilterChange({ searchQuery: '' })}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
            >
              ✕
            </button>
          )}
        </div>

        {/* Dönem / Ay Filtresi */}
        <div className="lg:col-span-3">
          <div className="relative">
            <Calendar className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-blue-600 dark:text-blue-400 pointer-events-none" />
            <select
              value={filters.ay || '11'}
              onChange={(e) => onFilterChange({ ay: e.target.value })}
              className="w-full pl-9 pr-8 py-2 text-xs sm:text-sm rounded-xl border border-blue-300 dark:border-blue-700 bg-blue-50/80 dark:bg-blue-950/50 text-blue-950 dark:text-blue-100 font-bold focus:outline-none focus:ring-2 focus:ring-blue-500 appearance-none cursor-pointer transition-all shadow-xs"
            >
              <option value="11">Dönem: KASIM 2026 (Aktif)</option>
              <option value="10">Dönem: EKİM 2026</option>
              <option value="9">Dönem: EYLÜL 2026</option>
              <option value="8">Dönem: AĞUSTOS 2026</option>
              <option value="7">Dönem: TEMMUZ 2026</option>
              <option value="6">Dönem: HAZİRAN 2026</option>
              <option value="5">Dönem: MAYIS 2026</option>
              <option value="4">Dönem: NİSAN 2026</option>
              <option value="3">Dönem: MART 2026</option>
              <option value="2">Dönem: ŞUBAT 2026</option>
              <option value="1">Dönem: OCAK 2026</option>
              <option value="all">Dönem: TÜM YIL (Genel Toplam)</option>
            </select>
            <ChevronDown className="w-3.5 h-3.5 absolute right-3 top-1/2 -translate-y-1/2 text-blue-600 dark:text-blue-400 pointer-events-none" />
          </div>
        </div>

        {/* Personel Filtresi */}
        <div className="lg:col-span-2">
          <div className="relative">
            <UserCheck className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            <select
              value={filters.personel}
              onChange={(e) => onFilterChange({ personel: e.target.value })}
              className="w-full pl-9 pr-8 py-2 text-xs sm:text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500 appearance-none font-medium cursor-pointer transition-all"
            >
              <option value="TÜMÜ">Personel: Tümü</option>
              {personnelList.map((p) => (
                <option key={p} value={p}>
                  {p} {currentUser?.username.toUpperCase() === p ? '(Siz)' : ''}
                </option>
              ))}
            </select>
            <ChevronDown className="w-3.5 h-3.5 absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
          </div>
        </div>

        {/* Müşteri Firma Filtresi */}
        <div className="lg:col-span-2">
          <div className="relative">
            <Building2 className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            <select
              value={filters.firma}
              onChange={(e) => onFilterChange({ firma: e.target.value })}
              className="w-full pl-9 pr-8 py-2 text-xs sm:text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500 appearance-none truncate cursor-pointer transition-all"
            >
              <option value="TÜMÜ">Firma: Tümü</option>
              {companiesList.slice(0, 100).map((c) => (
                <option key={c} value={c}>
                  {c.length > 25 ? c.slice(0, 25) + '...' : c}
                </option>
              ))}
            </select>
            <ChevronDown className="w-3.5 h-3.5 absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
          </div>
        </div>

        {/* Durum / Statü Filtresi */}
        <div className="lg:col-span-2">
          <div className="relative">
            <CheckCircle2 className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            <select
              value={filters.durum}
              onChange={(e) => onFilterChange({ durum: e.target.value })}
              className="w-full pl-9 pr-8 py-2 text-xs sm:text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500 appearance-none font-medium cursor-pointer transition-all"
            >
              {statuses.map((s) => (
                <option key={s} value={s}>
                  {s === 'TÜMÜ' ? 'Durum: Tümü' : s}
                </option>
              ))}
            </select>
            <ChevronDown className="w-3.5 h-3.5 absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
          </div>
        </div>
      </div>

      {/* 2. Satır: Tarih Butonları ve Gelişmiş Filtre Tetikleyici */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800/80">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-xs text-slate-500 dark:text-slate-400 font-medium flex items-center mr-1">
            <Calendar className="w-3.5 h-3.5 mr-1 text-slate-400" /> Tarih:
          </span>
          {dateOptions.map((opt) => (
            <button
              key={opt.value}
              onClick={() => onFilterChange({ tarihAraligi: opt.value })}
              className={`px-2.5 py-1 text-xs rounded-lg font-medium transition-all ${
                filters.tarihAraligi === opt.value
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              {opt.label}
            </button>
          ))}

          {/* Özel Tarih Seçici Açılır Kutu */}
          {filters.tarihAraligi === 'custom' && (
            <div className="flex items-center space-x-1.5 ml-2">
              <input
                type="date"
                value={filters.startDate}
                onChange={(e) => onFilterChange({ startDate: e.target.value })}
                className="px-2 py-1 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
              <span className="text-xs text-slate-400">-</span>
              <input
                type="date"
                value={filters.endDate}
                onChange={(e) => onFilterChange({ endDate: e.target.value })}
                className="px-2 py-1 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>
          )}
        </div>

        {/* Sağ: Gelişmiş Filtreler & Sıfırla */}
        <div className="flex items-center space-x-2">
          {/* ⚠️ Zarar / Riskli İşler Hızlı Filtre Butonu */}
          <button
            onClick={() => onFilterChange({ onlyRisky: !filters.onlyRisky })}
            className={`inline-flex items-center space-x-1.5 px-2.5 py-1 text-xs rounded-lg font-semibold transition-all border ${
              filters.onlyRisky
                ? 'bg-rose-500 text-white border-rose-600 shadow-sm animate-pulse'
                : 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-900/60 text-rose-700 dark:text-rose-400 hover:bg-rose-100 dark:hover:bg-rose-900/50'
            }`}
            title="Kârı negatif olan veya marjı %3'ün altındaki kritik sevkiyatları filtrele"
          >
            <AlertTriangle className="w-3.5 h-3.5" />
            <span>Zarar / Riskli İşler</span>
          </button>

          <button
            onClick={() => setIsAdvancedOpen(!isAdvancedOpen)}
            className={`inline-flex items-center space-x-1 px-2.5 py-1 text-xs rounded-lg font-medium transition-colors border ${
              isAdvancedOpen
                ? 'bg-blue-50 dark:bg-blue-950/40 border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-300'
                : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100'
            }`}
          >
            <Filter className="w-3.5 h-3.5" />
            <span>Güzergah Filtreleri</span>
          </button>

          {hasActiveFilters && (
            <button
              onClick={onResetFilters}
              title="Filtreleri Temizle"
              className="inline-flex items-center space-x-1 px-2.5 py-1 text-xs rounded-lg font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Sıfırla</span>
            </button>
          )}

          <div className="text-xs font-semibold px-2 py-1 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-lg">
            {totalFilteredCount} Sevkiyat
          </div>
        </div>
      </div>

      {/* 3. Satır: Açılır Gelişmiş Güzergah ve İl Filtreleri */}
      {isAdvancedOpen && (
        <div className="pt-3 border-t border-slate-100 dark:border-slate-800/80 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 animate-fadeIn">
          {/* Alınan İl */}
          <div>
            <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1 flex items-center">
              <MapPin className="w-3 h-3 mr-1 text-emerald-500" /> Alınan İl (Çıkış)
            </label>
            <select
              value={filters.alinanIl}
              onChange={(e) => onFilterChange({ alinanIl: e.target.value })}
              className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="TÜMÜ">Tüm İller</option>
              {citiesList.map((city) => (
                <option key={city} value={city}>
                  {city}
                </option>
              ))}
            </select>
          </div>

          {/* Teslim İl */}
          <div>
            <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1 flex items-center">
              <MapPin className="w-3 h-3 mr-1 text-rose-500" /> Teslim İl (Varış)
            </label>
            <select
              value={filters.teslimIl}
              onChange={(e) => onFilterChange({ teslimIl: e.target.value })}
              className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="TÜMÜ">Tüm İller</option>
              {citiesList.map((city) => (
                <option key={city} value={city}>
                  {city}
                </option>
              ))}
            </select>
          </div>

          {/* Araç Tipi */}
          <div>
            <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
              Araç Tipi
            </label>
            <select
              value={filters.aracTipi}
              onChange={(e) => onFilterChange({ aracTipi: e.target.value })}
              className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="TÜMÜ">Tümü (TIR, Kamyon, Kamyonet...)</option>
              <option value="TIR">TIR</option>
              <option value="KAMYON">KAMYON</option>
              <option value="KAMYONET">KAMYONET</option>
              <option value="SALKE ÖZMAL">SALKE ÖZMAL</option>
              <option value="PANELVAN">PANELVAN</option>
              <option value="40 DC">40 DC (Konteyner)</option>
            </select>
          </div>

          {/* Yük Tipi */}
          <div>
            <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
              Yük Tipi
            </label>
            <select
              value={filters.yukTipi}
              onChange={(e) => onFilterChange({ yukTipi: e.target.value })}
              className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="TÜMÜ">Tümü (Komple, Parsiyel...)</option>
              <option value="KOMPLE">KOMPLE</option>
              <option value="PARSİYEL">PARSİYEL</option>
              <option value="AMBAR">AMBAR</option>
              <option value="DEPOLAMA">DEPOLAMA</option>
            </select>
          </div>
        </div>
      )}
    </div>
  );
}
