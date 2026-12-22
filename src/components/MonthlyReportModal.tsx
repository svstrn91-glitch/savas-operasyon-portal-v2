'use client';

import React, { useMemo, useState } from 'react';
import {
  X,
  Printer,
  Truck,
  TrendingUp,
  AlertTriangle,
  ShieldCheck,
  Award,
  Eye,
  EyeOff,
  List,
  MapPin,
  Package,
  Building2,
  CheckCircle2,
  Lock,
  UserCheck,
  Route,
} from 'lucide-react';
import { Shipment, DashboardStats } from '@/lib/types';
import { formatCurrency, formatDate, formatNumber } from '@/lib/utils';

interface MonthlyReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedPeriodLabel: string;
  selectedCompany?: string | null;
  selectedPersonnel?: string | null;
  isAdmin?: boolean;
  shipments: Shipment[];
  stats: DashboardStats;
  personnelData: Array<{ name: string; count: number; satis: number; kar: number }>;
  topCompanies: Array<{ name: string; count: number }>;
}

const MAX_LEDGER_ROWS = 150;

export default function MonthlyReportModal(props: MonthlyReportModalProps) {
  if (!props.isOpen) return null;
  return (
    <MonthlyReportContent
      key={`${props.selectedPeriodLabel}-${props.selectedCompany || 'all'}-${props.shipments.length}`}
      {...props}
    />
  );
}

function getStatusLabel(status: string | undefined): string {
  switch (status) {
    case 'FATURA KESİLEBİLİR':
      return 'Tamamlandı';
    case 'TESLİM EDİLDİ':
      return 'Teslim Edildi';
    case 'YOLDA':
      return 'Yolda';
    case 'YÜKLEME YERİNDE':
      return 'Yüklemede';
    case 'BEKLESİN FATURASI':
      return 'İşlemde';
    default:
      return status || '-';
  }
}

function MonthlyReportContent({
  onClose,
  selectedPeriodLabel,
  selectedCompany = null,
  selectedPersonnel = null,
  isAdmin = false,
  shipments,
  stats,
  personnelData,
  topCompanies,
}: MonthlyReportModalProps) {
  const [reportMode, setReportMode] = useState<'customer' | 'internal'>('customer');
  const [showAmounts, setShowAmounts] = useState(true);
  const [includeLedger, setIncludeLedger] = useState(
    () => Boolean(selectedCompany) || shipments.length <= 50
  );

  // =========================================================================
  // MÜŞTERİ RAPORU HESAPLAMALARI (Maliyet, kâr, marj, tedarikçi içermez!)
  // =========================================================================
  const {
    uniqueDestinationCities,
    uniqueRouteCount,
    completedCount,
    completionRate,
    loadingOrWaitingCount,
    avgAmount,
    vehicleTypeBreakdown,
    cargoTypeBreakdown,
    topRoutesByVolume,
    topDestinationCities,
    primaryOperator,
    ledgerRows,
  } = useMemo(() => {
    const destSet = new Set<string>();
    const routeSet = new Set<string>();
    const vehicleMap = new Map<string, number>();
    const cargoMap = new Map<string, number>();
    const routeMap = new Map<string, { route: string; count: number; satis: number }>();
    const cityMap = new Map<string, number>();
    const operatorMap = new Map<string, number>();

    for (const s of shipments) {
      const alinanIl = (s.alinan_il || '').trim();
      const teslimIl = (s.teslim_il || '').trim();
      if (teslimIl) {
        destSet.add(teslimIl);
        cityMap.set(teslimIl, (cityMap.get(teslimIl) || 0) + 1);
      }
      if (alinanIl && teslimIl) {
        const route = `${alinanIl} ➔ ${teslimIl}`;
        routeSet.add(route);
        const existing = routeMap.get(route);
        if (!existing) {
          routeMap.set(route, { route, count: 1, satis: Number(s.satis) || 0 });
        } else {
          existing.count += 1;
          existing.satis += Number(s.satis) || 0;
        }
      }

      const aracTipi = (s.arac_tipi || '').trim() || 'Diğer';
      vehicleMap.set(aracTipi, (vehicleMap.get(aracTipi) || 0) + 1);

      const yukTipi = (s.yuk_tipi || '').trim() || 'Diğer';
      cargoMap.set(yukTipi, (cargoMap.get(yukTipi) || 0) + 1);

      const op = (s.personel || '').trim();
      if (op) {
        operatorMap.set(op, (operatorMap.get(op) || 0) + 1);
      }
    }

    const total = stats.totalCount || shipments.length;
    const completed = stats.faturaKesilebilirCount + stats.teslimEdildiCount;
    const rate = total > 0 ? (completed / total) * 100 : 0;
    const loadingWaiting = Math.max(total - completed - stats.yoldaCount, 0);
    const avg = total > 0 ? stats.totalSatis / total : 0;

    const toBreakdown = (map: Map<string, number>, limit = 6) =>
      Array.from(map.entries())
        .map(([label, count]) => ({
          label,
          count,
          pct: total > 0 ? (count / total) * 100 : 0,
        }))
        .sort((a, b) => b.count - a.count)
        .slice(0, limit);

    const routes = Array.from(routeMap.values())
      .map((item) => ({
        ...item,
        sharePct: total > 0 ? (item.count / total) * 100 : 0,
      }))
      .sort((a, b) => (b.count !== a.count ? b.count - a.count : b.satis - a.satis))
      .slice(0, 8);

    const cities = Array.from(cityMap.entries())
      .map(([city, count]) => ({
        city,
        count,
        sharePct: total > 0 ? (count / total) * 100 : 0,
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 8);

    const topOp =
      selectedPersonnel ||
      Array.from(operatorMap.entries()).sort((a, b) => b[1] - a[1])[0]?.[0] ||
      'Salke Operasyon Ekibi';

    const sortedLedger = [...shipments]
      .sort((a, b) => (b.tarih || '').localeCompare(a.tarih || ''))
      .slice(0, MAX_LEDGER_ROWS);

    return {
      uniqueDestinationCities: destSet.size,
      uniqueRouteCount: routeSet.size,
      completedCount: completed,
      completionRate: rate,
      loadingOrWaitingCount: loadingWaiting,
      avgAmount: avg,
      vehicleTypeBreakdown: toBreakdown(vehicleMap),
      cargoTypeBreakdown: toBreakdown(cargoMap),
      topRoutesByVolume: routes,
      topDestinationCities: cities,
      primaryOperator: topOp,
      ledgerRows: sortedLedger,
    };
  }, [shipments, stats, selectedPersonnel]);

  // =========================================================================
  // İÇ YÖNETİM HESAPLAMALARI (Yalnızca admin "İç Yönetim" moduna geçtiğinde)
  // =========================================================================
  const topProfitableRoutes = useMemo(() => {
    const rMap: Record<
      string,
      { route: string; count: number; alis: number; satis: number; kar: number }
    > = {};
    for (const s of shipments) {
      if (s.alinan_il && s.teslim_il) {
        const route = `${s.alinan_il} ➔ ${s.teslim_il}`;
        if (!rMap[route]) {
          rMap[route] = { route, count: 0, alis: 0, satis: 0, kar: 0 };
        }
        rMap[route].count++;
        rMap[route].alis += s.alis || 0;
        rMap[route].satis += s.satis || 0;
        rMap[route].kar += s.kar || 0;
      }
    }
    return Object.values(rMap)
      .sort((a, b) => b.kar - a.kar)
      .slice(0, 5);
  }, [shipments]);

  const riskyShipments = useMemo(
    () => shipments.filter((s) => (s.kar || 0) < 0 || ((s.satis || 0) > 0 && (s.oran || 0) < 0.03)),
    [shipments]
  );

  const totalRiskLoss = useMemo(
    () => riskyShipments.reduce((acc, s) => acc + (s.kar || 0), 0),
    [riskyShipments]
  );

  const handlePrint = () => {
    window.print();
  };

  const currentDate = new Date().toLocaleDateString('tr-TR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });

  const isCustomer = reportMode === 'customer';
  const totalCustomerPages = includeLedger ? 3 : 2;
  const ledgerTruncated = shipments.length > MAX_LEDGER_ROWS;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/80 backdrop-blur-md overflow-y-auto">
      {/* Üst Kontrol Çubuğu (Yazdırmada Gizlenir) */}
      <div className="fixed top-3 left-1/2 -translate-x-1/2 z-50 flex flex-wrap items-center justify-center gap-2 px-3 py-2 rounded-2xl bg-[#112233]/95 border border-[#1f3b56] shadow-2xl no-print max-w-[96vw]">
        {isAdmin && (
          <div className="inline-flex items-center p-0.5 rounded-xl bg-[#0b1622] border border-[#1f3b56]">
            <button
              type="button"
              onClick={() => setReportMode('customer')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                isCustomer
                  ? 'bg-[#0284c7] text-white shadow-xs'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Müşteri Raporu
            </button>
            <button
              type="button"
              onClick={() => setReportMode('internal')}
              className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                !isCustomer
                  ? 'bg-amber-600 text-white shadow-xs'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Lock className="w-3 h-3" />
              <span>İç Yönetim</span>
            </button>
          </div>
        )}

        {isCustomer && (
          <>
            <button
              type="button"
              onClick={() => setShowAmounts((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                showAmounts
                  ? 'bg-[#183650] text-[#34ccff] border-[#34ccff]/40'
                  : 'bg-[#0b1622] text-slate-300 border-[#1f3b56] hover:text-white'
              }`}
            >
              {showAmounts ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
              <span>{showAmounts ? 'Tutarlar Açık' : 'Tutarlar Gizli'}</span>
            </button>

            <button
              type="button"
              onClick={() => setIncludeLedger((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                includeLedger
                  ? 'bg-[#183650] text-emerald-300 border-emerald-400/40'
                  : 'bg-[#0b1622] text-slate-300 border-[#1f3b56] hover:text-white'
              }`}
            >
              <List className="w-3.5 h-3.5" />
              <span>Sevkiyat Dökümü {includeLedger ? 'Açık' : 'Kapalı'}</span>
            </button>
          </>
        )}

        <button
          type="button"
          onClick={handlePrint}
          className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-[#0284c7] hover:bg-[#0ea5e9] text-white font-bold text-xs shadow-lg shadow-[#0284c7]/25 transition-all cursor-pointer"
        >
          <Printer className="w-3.5 h-3.5" />
          <span>PDF Kaydet / Yazdır</span>
        </button>

        <button
          type="button"
          onClick={onClose}
          title="Kapat"
          className="p-1.5 rounded-xl bg-[#183650] text-slate-200 hover:bg-[#1f3b56] border border-white/10 transition-all cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Rapor Konteyneri - Tam A4 Vektörel Sayfalar */}
      <div className="w-full max-w-4xl my-auto pt-20 pb-8 sm:pt-16">
        <div id="printable-report" className="space-y-8 bg-slate-200/40 p-3 sm:p-4 rounded-3xl">
          {isCustomer ? (
            <>
              {/* ==================================================== */}
              {/* MÜŞTERİ SAYFA 1: HİZMET & OPERASYON ÖZETİ            */}
              {/* ==================================================== */}
              <div className="print-page bg-white text-[#183650] p-8 sm:p-11 rounded-2xl shadow-xl flex flex-col justify-between border border-[#d6e2ec]">
                <div>
                  {/* Salke Kurumsal Başlık */}
                  <div className="flex items-center justify-between border-b-[3px] border-[#183650] pb-5 mb-6">
                    <div className="flex items-center space-x-3">
                      <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-[#183650] via-[#0284c7] to-[#34ccff] flex items-center justify-center text-white shadow-md">
                        <Truck className="w-7 h-7" />
                      </div>
                      <div>
                        <h1 className="text-2xl font-black tracking-tight text-[#183650]">
                          SALKE <span className="text-[#0284c7]">LOJİSTİK</span>
                        </h1>
                        <p className="text-[11px] uppercase tracking-widest font-semibold text-slate-500">
                          Uluslararası & Yurtiçi Taşımacılık Çözümleri
                        </p>
                      </div>
                    </div>

                    <div className="text-right">
                      <span className="inline-block px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-[#eefaff] text-[#0284c7] border border-[#b0e7ff] mb-1">
                        MÜŞTERİ FAALİYET RAPORU
                      </span>
                      <h2 className="text-base font-extrabold text-[#183650]">{selectedPeriodLabel}</h2>
                      <p className="text-[11px] text-slate-500">Rapor Tarihi: {currentDate}</p>
                    </div>
                  </div>

                  {/* Müşteri & Sorumlu Bilgi Bandı */}
                  <div className="p-4 rounded-xl bg-gradient-to-r from-[#183650] to-[#0f2b44] text-white mb-6 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-xl bg-[#34ccff]/20 border border-[#34ccff]/40 flex items-center justify-center text-[#34ccff] shrink-0">
                        <Building2 className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <span className="text-[10px] uppercase tracking-wider text-[#76d8ff] font-bold block">
                          {selectedCompany ? 'Rapor Hazırlanan Kurum' : 'Rapor Kapsamı'}
                        </span>
                        <span className="text-sm font-bold block truncate">
                          {selectedCompany || 'Kurumsal Operasyonel Hizmet Özeti'}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-slate-200 shrink-0">
                      <UserCheck className="w-4 h-4 text-[#34ccff]" />
                      <span>
                        Operasyon Sorumlusu: <strong className="text-white">{primaryOperator}</strong>
                      </span>
                    </div>
                  </div>

                  {/* 4 Müşteri Dostu KPI Kartı (Maliyet & Kâr Yok) */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5 mb-6">
                    <div className="p-4 rounded-xl bg-[#f3f6f9] border border-[#d6e2ec]">
                      <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
                        Toplam Sevkiyat
                      </span>
                      <div className="text-2xl font-black text-[#183650] mt-1 tabular-nums">
                        {formatNumber(stats.totalCount)}
                      </div>
                      <span className="text-[11px] text-slate-500 mt-1 block">
                        Gerçekleştirilen sefer
                      </span>
                    </div>

                    {showAmounts ? (
                      <div className="p-4 rounded-xl bg-[#eefaff] border border-[#b0e7ff]">
                        <span className="text-[10px] font-bold text-[#0369a1] uppercase tracking-wider block">
                          Toplam Hizmet Tutarı
                        </span>
                        <div className="text-lg sm:text-xl font-black text-[#0284c7] mt-1 tabular-nums truncate">
                          {formatCurrency(stats.totalSatis)}
                        </div>
                        <span className="text-[11px] text-[#0369a1] mt-1 block tabular-nums">
                          Ort. {formatCurrency(avgAmount)} / sefer
                        </span>
                      </div>
                    ) : (
                      <div className="p-4 rounded-xl bg-[#eefaff] border border-[#b0e7ff]">
                        <span className="text-[10px] font-bold text-[#0369a1] uppercase tracking-wider block">
                          Aktif Güzergâh
                        </span>
                        <div className="text-2xl font-black text-[#0284c7] mt-1 tabular-nums">
                          {formatNumber(uniqueRouteCount)}
                        </div>
                        <span className="text-[11px] text-[#0369a1] mt-1 block">
                          Farklı taşıma hattı
                        </span>
                      </div>
                    )}

                    <div className="p-4 rounded-xl bg-[#f3f6f9] border border-[#d6e2ec]">
                      <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
                        Ulaşılan Şehir
                      </span>
                      <div className="text-2xl font-black text-[#183650] mt-1 tabular-nums">
                        {formatNumber(uniqueDestinationCities)}
                      </div>
                      <span className="text-[11px] text-slate-500 mt-1 block">
                        Farklı teslimat ili
                      </span>
                    </div>

                    <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200">
                      <span className="text-[10px] font-bold text-emerald-800 uppercase tracking-wider block">
                        Teslimat Oranı
                      </span>
                      <div className="text-2xl font-black text-emerald-700 mt-1 tabular-nums">
                        %{completionRate.toLocaleString('tr-TR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}
                      </div>
                      <span className="text-[11px] text-emerald-700 mt-1 block tabular-nums">
                        {formatNumber(completedCount)} tamamlanan
                      </span>
                    </div>
                  </div>

                  {/* Operasyon Durum Özeti Bandı */}
                  <div className="p-4 rounded-xl bg-[#f7f9fc] border border-[#d6e2ec] mb-6 flex flex-wrap items-center justify-around gap-4 text-center">
                    <div>
                      <span className="text-[11px] font-semibold text-slate-500 block">
                        Teslim Edildi / Faturalanabilir
                      </span>
                      <span className="text-lg font-extrabold text-emerald-600 tabular-nums">
                        {formatNumber(completedCount)} Araç
                      </span>
                      {showAmounts && (
                        <span className="text-[11px] text-slate-500 block tabular-nums">
                          ({formatCurrency(stats.faturaKesilebilirTutar)})
                        </span>
                      )}
                    </div>
                    <div className="w-px h-8 bg-[#d6e2ec] hidden sm:block" />
                    <div>
                      <span className="text-[11px] font-semibold text-slate-500 block">
                        Yoldaki Araçlar (Transit)
                      </span>
                      <span className="text-lg font-extrabold text-[#0284c7] tabular-nums">
                        {formatNumber(stats.yoldaCount)} Araç
                      </span>
                      <span className="text-[11px] text-slate-500 block">Aktif sevkiyat</span>
                    </div>
                    <div className="w-px h-8 bg-[#d6e2ec] hidden sm:block" />
                    <div>
                      <span className="text-[11px] font-semibold text-slate-500 block">
                        Yükleme / İşlemde
                      </span>
                      <span className="text-lg font-extrabold text-[#183650] tabular-nums">
                        {formatNumber(loadingOrWaitingCount)} Araç
                      </span>
                      <span className="text-[11px] text-slate-500 block">Planlanan & beklemede</span>
                    </div>
                  </div>

                  {/* Araç Tipi & Yük Tipi Dağılımı */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="border border-[#d6e2ec] rounded-xl p-4">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-[#183650] mb-3 flex items-center gap-1.5">
                        <Truck className="w-4 h-4 text-[#0284c7]" /> Araç Tipi Dağılımı
                      </h3>
                      <div className="space-y-2.5">
                        {vehicleTypeBreakdown.length === 0 ? (
                          <p className="text-xs text-slate-400">Kayıt bulunamadı.</p>
                        ) : (
                          vehicleTypeBreakdown.map((item) => (
                            <div key={item.label} className="space-y-1">
                              <div className="flex justify-between text-xs font-medium">
                                <span className="font-bold text-[#183650] truncate pr-2">
                                  {item.label}
                                </span>
                                <span className="text-slate-600 tabular-nums whitespace-nowrap">
                                  {formatNumber(item.count)} araç (%{item.pct.toFixed(1)})
                                </span>
                              </div>
                              <div className="w-full h-2 rounded-full bg-[#e9f0f6] overflow-hidden">
                                <div
                                  className="h-full rounded-full bg-gradient-to-r from-[#183650] to-[#34ccff]"
                                  style={{ width: `${Math.max(item.pct, 2)}%` }}
                                />
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                    </div>

                    <div className="border border-[#d6e2ec] rounded-xl p-4">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-[#183650] mb-3 flex items-center gap-1.5">
                        <Package className="w-4 h-4 text-emerald-600" /> Yük Tipi Dağılımı
                      </h3>
                      <div className="space-y-2.5">
                        {cargoTypeBreakdown.length === 0 ? (
                          <p className="text-xs text-slate-400">Kayıt bulunamadı.</p>
                        ) : (
                          cargoTypeBreakdown.map((item) => (
                            <div key={item.label} className="space-y-1">
                              <div className="flex justify-between text-xs font-medium">
                                <span className="font-bold text-[#183650] truncate pr-2">
                                  {item.label}
                                </span>
                                <span className="text-slate-600 tabular-nums whitespace-nowrap">
                                  {formatNumber(item.count)} sefer (%{item.pct.toFixed(1)})
                                </span>
                              </div>
                              <div className="w-full h-2 rounded-full bg-[#e9f0f6] overflow-hidden">
                                <div
                                  className="h-full rounded-full bg-gradient-to-r from-emerald-600 to-teal-400"
                                  style={{ width: `${Math.max(item.pct, 2)}%` }}
                                />
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Sayfa 1 Dipnot */}
                <div className="pt-5 mt-6 border-t border-[#d6e2ec] text-slate-400 text-[10px] flex justify-between items-center">
                  <span>Salke Lojistik Müşteri Faaliyet Raporu • Sayfa 1 / {totalCustomerPages}</span>
                  <span>www.salke.com.tr • info@salke.com.tr</span>
                </div>
              </div>

              {/* ==================================================== */}
              {/* MÜŞTERİ SAYFA 2: GÜZERGÂH & BÖLGESEL DAĞILIM         */}
              {/* ==================================================== */}
              <div className="print-page bg-white text-[#183650] p-8 sm:p-11 rounded-2xl shadow-xl flex flex-col justify-between border border-[#d6e2ec]">
                <div>
                  {/* Sayfa 2 Başlık */}
                  <div className="flex items-center justify-between border-b-2 border-[#0284c7] pb-4 mb-6">
                    <div>
                      <h2 className="text-xl font-black text-[#183650]">
                        GÜZERGÂH &amp; BÖLGESEL DAĞILIM
                      </h2>
                      <p className="text-xs text-slate-500">
                        En sık kullanılan taşıma hatları ve teslimat ili yoğunluk analizi
                      </p>
                    </div>
                    <span className="text-[11px] font-bold text-[#0284c7] bg-[#eefaff] px-3 py-1 rounded-full border border-[#b0e7ff]">
                      BÖLÜM 2 / {totalCustomerPages}
                    </span>
                  </div>

                  {/* 1. En Yoğun Güzergâhlar Tablosu (Kâr/Maliyet Yok) */}
                  <div className="mb-6">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-[#183650] mb-3 flex items-center gap-1.5">
                      <Route className="w-4 h-4 text-[#0284c7]" /> En Yoğun Kullanılan Güzergâhlar (İlk 8 Rota)
                    </h3>
                    <div className="border border-[#d6e2ec] rounded-xl overflow-hidden">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-[#f3f6f9] text-[#183650] font-bold border-b border-[#d6e2ec]">
                          <tr>
                            <th className="py-2.5 px-3 w-12">Sıra</th>
                            <th className="py-2.5 px-3">Güzergâh (Çıkış ➔ Varış)</th>
                            <th className="py-2.5 px-3 text-center">Sevkiyat</th>
                            <th className="py-2.5 px-3 text-right">Pay</th>
                            {showAmounts && (
                              <>
                                <th className="py-2.5 px-3 text-right">Hizmet Tutarı</th>
                                <th className="py-2.5 px-3 text-right">Ort. Sefer</th>
                              </>
                            )}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 font-medium">
                          {topRoutesByVolume.map((r, idx) => (
                            <tr key={r.route} className={idx % 2 === 0 ? 'bg-white' : 'bg-[#f7f9fc]'}>
                              <td className="py-2 px-3 text-slate-400 font-bold">#{idx + 1}</td>
                              <td className="py-2 px-3 font-bold text-[#183650]">{r.route}</td>
                              <td className="py-2 px-3 text-center text-slate-700 tabular-nums">
                                {formatNumber(r.count)} araç
                              </td>
                              <td className="py-2 px-3 text-right font-bold text-[#0284c7] tabular-nums">
                                %{r.sharePct.toFixed(1)}
                              </td>
                              {showAmounts && (
                                <>
                                  <td className="py-2 px-3 text-right text-slate-700 tabular-nums">
                                    {formatCurrency(r.satis)}
                                  </td>
                                  <td className="py-2 px-3 text-right text-slate-500 tabular-nums">
                                    {formatCurrency(r.count > 0 ? r.satis / r.count : 0)}
                                  </td>
                                </>
                              )}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* 2. Teslimat Bölgesi (Varış İli) Yoğunluğu */}
                  <div className="mb-6">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-[#183650] mb-3 flex items-center gap-1.5">
                      <MapPin className="w-4 h-4 text-[#0284c7]" /> Teslimat Bölgesi (Varış İli) Dağılımı
                    </h3>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                      {topDestinationCities.map((c) => (
                        <div
                          key={c.city}
                          className="p-3 rounded-xl bg-[#f7f9fc] border border-[#d6e2ec] space-y-1.5"
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="text-xs font-bold text-[#183650] truncate" title={c.city}>
                              {c.city}
                            </span>
                            <span className="text-[10px] font-bold text-[#0284c7] tabular-nums">
                              %{c.sharePct.toFixed(1)}
                            </span>
                          </div>
                          <div className="text-sm font-extrabold text-[#183650] tabular-nums">
                            {formatNumber(c.count)} sevkiyat
                          </div>
                          <div className="w-full h-1.5 rounded-full bg-[#e9f0f6] overflow-hidden">
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-[#0284c7] to-[#34ccff]"
                              style={{ width: `${Math.max(c.sharePct, 4)}%` }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* 3. Hizmet Kalitesi & Güvence Bandı */}
                  <div className="p-4 rounded-xl bg-[#eefaff] border border-[#b0e7ff] mb-6 flex items-start gap-3">
                    <CheckCircle2 className="w-5 h-5 text-[#0284c7] shrink-0 mt-0.5" />
                    <div className="text-xs text-[#183650] space-y-1">
                      <span className="font-bold uppercase tracking-wider block">
                        Salke Lojistik Hizmet Standartı
                      </span>
                      <p className="leading-relaxed text-slate-700">
                        Tüm operasyonlarımız deneyimli operasyon ekibimiz tarafından uçtan uca takip edilmekte;
                        evrak, irsaliye ve teslimat süreçleri zamanında ve şeffaf biçimde raporlanmaktadır.
                        İş birliğiniz için teşekkür ederiz.
                      </p>
                    </div>
                  </div>

                  {/* İmza & Onay Alanı */}
                  <div className="pt-4 border-t border-[#d6e2ec]">
                    <div className="grid grid-cols-2 gap-6 text-center">
                      <div className="border border-[#d6e2ec] rounded-xl p-4 h-24 flex flex-col justify-between">
                        <span className="text-[11px] font-bold text-[#183650] uppercase tracking-wider">
                          Salke Lojistik Operasyon
                        </span>
                        <span className="text-[11px] text-slate-400 italic">
                          {primaryOperator} • İmza &amp; Kaşe
                        </span>
                      </div>
                      <div className="border border-[#d6e2ec] rounded-xl p-4 h-24 flex flex-col justify-between">
                        <span className="text-[11px] font-bold text-[#183650] uppercase tracking-wider truncate px-1">
                          {selectedCompany || 'Müşteri Yetkilisi'}
                        </span>
                        <span className="text-[11px] text-slate-400 italic">İmza &amp; Tarih</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Sayfa 2 Dipnot */}
                <div className="pt-5 mt-6 border-t border-[#d6e2ec] text-slate-400 text-[10px] flex justify-between items-center">
                  <span>Salke Lojistik Müşteri Faaliyet Raporu • Sayfa 2 / {totalCustomerPages}</span>
                  <span>www.salke.com.tr • info@salke.com.tr</span>
                </div>
              </div>

              {/* ==================================================== */}
              {/* MÜŞTERİ SAYFA 3: SEVKİYAT DÖKÜMÜ (İSTEĞE BAĞLI)      */}
              {/* ==================================================== */}
              {includeLedger && (
                <div className="print-page bg-white text-[#183650] p-8 sm:p-10 rounded-2xl shadow-xl flex flex-col justify-between border border-[#d6e2ec]">
                  <div>
                    <div className="flex items-center justify-between border-b-2 border-[#183650] pb-3.5 mb-5">
                      <div>
                        <h2 className="text-lg font-black text-[#183650]">
                          DÖNEM SEVKİYAT DÖKÜMÜ (EKSTRE)
                        </h2>
                        <p className="text-xs text-slate-500">
                          {selectedCompany ? `${selectedCompany} • ` : ''}
                          {selectedPeriodLabel} ({formatNumber(stats.totalCount)} sevkiyat)
                        </p>
                      </div>
                      <span className="text-[11px] font-bold text-[#0284c7] bg-[#eefaff] px-3 py-1 rounded-full border border-[#b0e7ff]">
                        BÖLÜM 3 / 3
                      </span>
                    </div>

                    <div className="border border-[#d6e2ec] rounded-xl overflow-hidden">
                      <table className="w-full text-left text-[10px]">
                        <thead className="bg-[#183650] text-white font-bold">
                          <tr>
                            <th className="py-2 px-2">Tarih</th>
                            <th className="py-2 px-2">Güzergâh</th>
                            <th className="py-2 px-2">Araç / Yük</th>
                            <th className="py-2 px-2">Plaka</th>
                            <th className="py-2 px-2">İrsaliye / Fatura No</th>
                            <th className="py-2 px-2 text-center">Durum</th>
                            {showAmounts && <th className="py-2 px-2 text-right">Tutar</th>}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {ledgerRows.map((s, idx) => (
                            <tr
                              key={s.id}
                              className={idx % 2 === 0 ? 'bg-white' : 'bg-[#f7f9fc]'}
                            >
                              <td className="py-1.5 px-2 whitespace-nowrap tabular-nums text-slate-600">
                                {formatDate(s.tarih)}
                              </td>
                              <td className="py-1.5 px-2 font-semibold text-[#183650]">
                                {s.alinan_il} ➔ {s.teslim_il}
                              </td>
                              <td className="py-1.5 px-2 text-slate-600 whitespace-nowrap">
                                {[s.arac_tipi, s.yuk_tipi].filter(Boolean).join(' / ') || '-'}
                              </td>
                              <td className="py-1.5 px-2 font-mono text-slate-700 whitespace-nowrap">
                                {s.plaka || '-'}
                              </td>
                              <td className="py-1.5 px-2 text-slate-600 max-w-[140px] truncate">
                                {s.irs_fatura_detay || '-'}
                              </td>
                              <td className="py-1.5 px-2 text-center whitespace-nowrap">
                                <span className="inline-block px-1.5 py-0.5 rounded bg-[#eefaff] text-[#0369a1] font-semibold">
                                  {getStatusLabel(s.arac_durumu)}
                                </span>
                              </td>
                              {showAmounts && (
                                <td className="py-1.5 px-2 text-right font-bold text-[#183650] whitespace-nowrap tabular-nums">
                                  {formatCurrency(s.satis)}
                                </td>
                              )}
                            </tr>
                          ))}
                        </tbody>
                        <tfoot className="bg-[#f3f6f9] border-t-2 border-[#183650] font-extrabold text-[#183650]">
                          <tr>
                            <td colSpan={6} className="py-2 px-2">
                              Toplam {formatNumber(stats.totalCount)} Sevkiyat
                              {ledgerTruncated && (
                                <span className="ml-2 font-medium text-slate-500">
                                  (İlk {MAX_LEDGER_ROWS} satır gösteriliyor)
                                </span>
                              )}
                            </td>
                            {showAmounts && (
                              <td className="py-2 px-2 text-right tabular-nums text-[#0284c7]">
                                {formatCurrency(stats.totalSatis)}
                              </td>
                            )}
                          </tr>
                        </tfoot>
                      </table>
                    </div>
                  </div>

                  <div className="pt-4 mt-5 border-t border-[#d6e2ec] text-slate-400 text-[10px] flex justify-between items-center">
                    <span>Salke Lojistik Müşteri Faaliyet Raporu • Sayfa 3 / 3</span>
                    <span>www.salke.com.tr • info@salke.com.tr</span>
                  </div>
                </div>
              )}
            </>
          ) : (
            <>
              {/* ==================================================== */}
              {/* İÇ YÖNETİM SAYFA 1: YÖNETİCİ & FİNANSAL ÖZET         */}
              {/* ==================================================== */}
              <div className="print-page bg-white text-slate-900 p-8 sm:p-12 rounded-2xl shadow-xl flex flex-col justify-between border border-slate-200">
                <div>
                  <div className="flex items-center justify-between border-b-[3px] border-[#183650] pb-5 mb-8">
                    <div className="flex items-center space-x-3">
                      <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-[#183650] via-[#0284c7] to-[#34ccff] flex items-center justify-center text-white shadow-md">
                        <Truck className="w-7 h-7" />
                      </div>
                      <div>
                        <h1 className="text-2xl font-black tracking-tight text-[#183650]">
                          SALKE <span className="text-[#0284c7]">LOJİSTİK</span>
                        </h1>
                        <p className="text-xs uppercase tracking-widest font-semibold text-slate-500">
                          Operasyonel Taşımacılık &amp; Filo Yönetimi
                        </p>
                      </div>
                    </div>

                    <div className="text-right">
                      <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-amber-50 text-amber-800 border border-amber-300 mb-1">
                        <Lock className="w-3 h-3" /> GİZLİ — İÇ YÖNETİM RAPORU
                      </span>
                      <h2 className="text-lg font-bold text-slate-900">{selectedPeriodLabel}</h2>
                      <p className="text-xs text-slate-400">Rapor Tarihi: {currentDate}</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8">
                    <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                      <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Toplam Ciro</span>
                      <div className="text-xl sm:text-2xl font-black text-slate-900 mt-1 tabular-nums">
                        {formatCurrency(stats.totalSatis)}
                      </div>
                      <span className="text-[11px] text-slate-500 mt-1 block">Brüt Operasyon Hacmi</span>
                    </div>

                    <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                      <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Taşıma Maliyeti</span>
                      <div className="text-xl sm:text-2xl font-black text-slate-800 mt-1 tabular-nums">
                        {formatCurrency(stats.totalAlis)}
                      </div>
                      <span className="text-[11px] text-slate-500 mt-1 block">Tedarikçi &amp; Nakliye</span>
                    </div>

                    <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200">
                      <span className="text-xs font-bold text-emerald-800 uppercase tracking-wider">Net Faaliyet Kârı</span>
                      <div className="text-xl sm:text-2xl font-black text-emerald-700 mt-1 tabular-nums">
                        {formatCurrency(stats.totalKar)}
                      </div>
                      <span className="text-[11px] font-semibold text-emerald-600 mt-1 block">
                        %{(stats.averageMargin * 100).toFixed(1)} Kâr Marjı
                      </span>
                    </div>

                    <div className="p-4 rounded-xl bg-[#eefaff] border border-[#b0e7ff]">
                      <span className="text-xs font-bold text-[#0369a1] uppercase tracking-wider">Sevkiyat Adedi</span>
                      <div className="text-xl sm:text-2xl font-black text-[#183650] mt-1 tabular-nums">
                        {formatNumber(stats.totalCount)}
                      </div>
                      <span className="text-[11px] font-semibold text-[#0284c7] mt-1 block">Tamamlanan İş</span>
                    </div>
                  </div>

                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 mb-8 flex flex-wrap items-center justify-around gap-4 text-center">
                    <div>
                      <span className="text-xs font-medium text-slate-500 block">Fatura Kesilebilir</span>
                      <span className="text-lg font-bold text-emerald-600">{stats.faturaKesilebilirCount} Araç</span>
                      <span className="text-xs text-slate-400 block font-medium">({formatCurrency(stats.faturaKesilebilirTutar)})</span>
                    </div>
                    <div className="w-px h-8 bg-slate-200 hidden sm:block" />
                    <div>
                      <span className="text-xs font-medium text-slate-500 block">Yoldaki Araçlar</span>
                      <span className="text-lg font-bold text-[#0284c7]">{stats.yoldaCount} Araç</span>
                      <span className="text-xs text-slate-400 block font-medium">Aktif Transit</span>
                    </div>
                    <div className="w-px h-8 bg-slate-200 hidden sm:block" />
                    <div>
                      <span className="text-xs font-medium text-slate-500 block">Teslim Edilenler</span>
                      <span className="text-lg font-bold text-[#183650]">{stats.teslimEdildiCount} Araç</span>
                      <span className="text-xs text-slate-400 block font-medium">Varış Noktasında</span>
                    </div>
                  </div>

                  <div className="mb-4">
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="text-sm font-bold uppercase tracking-wider text-slate-800 flex items-center gap-1.5">
                        <Award className="w-4 h-4 text-amber-500" /> Ayın Operasyonel Personel Katkısı
                      </h3>
                      <span className="text-xs text-slate-500">Kârlılık Sıralaması</span>
                    </div>

                    <div className="border border-slate-200 rounded-xl overflow-hidden">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200">
                          <tr>
                            <th className="py-2.5 px-3">Sıra</th>
                            <th className="py-2.5 px-3">Personel</th>
                            <th className="py-2.5 px-3 text-center">Sevkiyat</th>
                            <th className="py-2.5 px-3 text-right">Toplam Ciro</th>
                            <th className="py-2.5 px-3 text-right">Üretilen Kâr</th>
                            <th className="py-2.5 px-3 text-right">Kâr Katkısı</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 font-medium">
                          {personnelData.slice(0, 6).map((p, idx) => {
                            const contribution = stats.totalKar > 0 ? (p.kar / stats.totalKar) * 100 : 0;
                            return (
                              <tr key={p.name} className={idx % 2 === 0 ? 'bg-white' : 'bg-slate-50/50'}>
                                <td className="py-2 px-3 text-slate-400 font-bold">#{idx + 1}</td>
                                <td className="py-2 px-3 font-bold text-slate-900">{p.name}</td>
                                <td className="py-2 px-3 text-center text-slate-700">{p.count}</td>
                                <td className="py-2 px-3 text-right text-slate-700 tabular-nums">{formatCurrency(p.satis)}</td>
                                <td className="py-2 px-3 text-right font-bold text-emerald-700 tabular-nums">{formatCurrency(p.kar)}</td>
                                <td className="py-2 px-3 text-right text-[#0284c7] font-bold tabular-nums">%{contribution.toFixed(1)}</td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>

                <div className="pt-6 border-t border-slate-200 text-slate-400 text-[10px] flex justify-between items-center">
                  <span>Salke Lojistik İç Yönetim Raporu • Sayfa 1 / 2</span>
                  <span>Gizli &amp; Ticari Sır Niteliğindedir — Müşteriyle Paylaşmayınız</span>
                </div>
              </div>

              {/* ==================================================== */}
              {/* İÇ YÖNETİM SAYFA 2: STRATEJİK ROTALAR & RİSK ANALİZİ */}
              {/* ==================================================== */}
              <div className="print-page bg-white text-slate-900 p-8 sm:p-12 rounded-2xl shadow-xl flex flex-col justify-between border border-slate-200">
                <div>
                  <div className="flex items-center justify-between border-b-2 border-[#0284c7] pb-4 mb-6">
                    <div>
                      <h2 className="text-xl font-black text-[#183650]">STRATEJİK OPERASYON ANALİZİ</h2>
                      <p className="text-xs text-slate-500">Güzergâh kârlılığı, kurumsal müşteri hacmi ve risk takibi</p>
                    </div>
                    <span className="text-xs font-bold text-[#0284c7] bg-[#eefaff] px-3 py-1 rounded-full border border-[#b0e7ff]">
                      BÖLÜM 2 / 2
                    </span>
                  </div>

                  <div className="mb-6">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800 mb-3 flex items-center gap-1.5">
                      <TrendingUp className="w-4 h-4 text-emerald-600" /> En Yüksek Kâr Üreten 5 Güzergâh (Rota)
                    </h3>
                    <div className="border border-slate-200 rounded-xl overflow-hidden">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200">
                          <tr>
                            <th className="py-2 px-3">Rota</th>
                            <th className="py-2 px-3 text-center">Hacim</th>
                            <th className="py-2 px-3 text-right">Toplam Ciro</th>
                            <th className="py-2 px-3 text-right">Net Kâr</th>
                            <th className="py-2 px-3 text-right">Marj</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 font-medium">
                          {topProfitableRoutes.map((r) => {
                            const margin = r.alis > 0 ? (r.kar / r.alis) * 100 : 0;
                            return (
                              <tr key={r.route} className="bg-white">
                                <td className="py-2 px-3 font-bold text-slate-900">{r.route}</td>
                                <td className="py-2 px-3 text-center text-slate-600">{r.count} araç</td>
                                <td className="py-2 px-3 text-right text-slate-700 tabular-nums">{formatCurrency(r.satis)}</td>
                                <td className="py-2 px-3 text-right font-bold text-emerald-700 tabular-nums">{formatCurrency(r.kar)}</td>
                                <td className="py-2 px-3 text-right text-[#0284c7] font-bold tabular-nums">%{margin.toFixed(1)}</td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  <div className="mb-6">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800 mb-3 flex items-center gap-1.5">
                      <ShieldCheck className="w-4 h-4 text-[#0284c7]" /> En Yüksek Hacimli Kurumsal Müşteriler
                    </h3>
                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                      {topCompanies.slice(0, 5).map((c, i) => (
                        <div key={c.name} className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-center">
                          <span className="text-[10px] font-bold text-slate-400 block">#{i + 1} MÜŞTERİ</span>
                          <span className="text-xs font-bold text-slate-900 block truncate mt-0.5" title={c.name}>
                            {c.name}
                          </span>
                          <span className="text-xs font-extrabold text-[#0284c7] block mt-1">
                            {c.count} Sevkiyat
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="p-4 rounded-xl bg-amber-50/70 border border-amber-200 mb-8">
                    <div className="flex items-start space-x-3">
                      <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                      <div className="text-xs text-amber-950 space-y-1">
                        <span className="font-bold uppercase tracking-wider block">Kârlılık &amp; Risk Denetimi:</span>
                        {riskyShipments.length > 0 ? (
                          <p>
                            Seçilen dönemde <b>{riskyShipments.length} adet</b> sevkiyat zarar etmiş veya %3 marj sınırının altında kalmıştır.
                            Bu operasyonların toplam net etkisi <b>{formatCurrency(totalRiskLoss)}</b> kâr/zarar seviyesindedir. Fiyatlandırma politikası gözden geçirilmelidir.
                          </p>
                        ) : (
                          <p>
                            Seçilen dönemde zarar eden veya %3 marj sınırının altında kalan riskli sevkiyat bulunmamaktadır. Tüm operasyonlar kâr hedeflerine uygun yürütülmüştür.
                          </p>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="pt-6 border-t border-slate-200">
                    <div className="grid grid-cols-2 gap-8 text-center">
                      <div className="border border-slate-200 rounded-xl p-4 h-28 flex flex-col justify-between">
                        <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                          Raporu Hazırlayan (Operasyon)
                        </span>
                        <span className="text-xs text-slate-400 font-medium italic">İmza &amp; Kaşe</span>
                      </div>
                      <div className="border border-slate-200 rounded-xl p-4 h-28 flex flex-col justify-between">
                        <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                          Yönetim Onayı (Genel Müdürlük)
                        </span>
                        <span className="text-xs text-slate-400 font-medium italic">İmza &amp; Tarih</span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="pt-6 border-t border-slate-200 text-slate-400 text-[10px] flex justify-between items-center">
                  <span>Salke Lojistik İç Yönetim Raporu • Sayfa 2 / 2</span>
                  <span>Gizli &amp; Ticari Sır Niteliğindedir</span>
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Global Print Stili: Sadece #printable-report çıktısını A4 olarak yazdırır */}
      <style jsx global>{`
        @media print {
          body {
            background: white !important;
            margin: 0 !important;
            padding: 0 !important;
          }
          body * {
            visibility: hidden;
          }
          #printable-report,
          #printable-report * {
            visibility: visible;
          }
          #printable-report {
            position: absolute !important;
            left: 0 !important;
            top: 0 !important;
            width: 100% !important;
            margin: 0 !important;
            padding: 0 !important;
            background: white !important;
          }
          .print-page {
            page-break-after: always !important;
            break-after: page !important;
            min-height: 280mm !important;
            margin: 0 !important;
            padding: 12mm 15mm !important;
            border: none !important;
            box-shadow: none !important;
            border-radius: 0 !important;
          }
          .print-page:last-child {
            page-break-after: auto !important;
            break-after: auto !important;
          }
          .no-print {
            display: none !important;
          }
        }
      `}</style>
    </div>
  );
}
