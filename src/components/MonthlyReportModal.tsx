'use client';

import React, { useMemo } from 'react';
import { X, Printer, Truck, TrendingUp, AlertTriangle, ShieldCheck, Award } from 'lucide-react';
import { Shipment, DashboardStats } from '@/lib/types';
import { formatCurrency, formatNumber } from '@/lib/utils';

interface MonthlyReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedPeriodLabel: string;
  shipments: Shipment[];
  stats: DashboardStats;
  personnelData: Array<{ name: string; count: number; satis: number; kar: number }>;
  topCompanies: Array<{ name: string; count: number }>;
}

export default function MonthlyReportModal({
  isOpen,
  onClose,
  selectedPeriodLabel,
  shipments,
  stats,
  personnelData,
  topCompanies,
}: MonthlyReportModalProps) {
  // En Kârlı 5 Rota Hesabı
  const topProfitableRoutes = useMemo(() => {
    const rMap: Record<string, { route: string; count: number; alis: number; satis: number; kar: number }> = {};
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

  // Zararlı / Düşük Marjlı Sevkiyatlar
  const riskyShipments = useMemo(() => {
    return shipments.filter((s) => (s.kar || 0) < 0 || ((s.satis || 0) > 0 && (s.oran || 0) < 0.03));
  }, [shipments]);

  const totalRiskLoss = useMemo(() => {
    return riskyShipments.reduce((acc, s) => acc + (s.kar || 0), 0);
  }, [riskyShipments]);

  if (!isOpen) return null;

  const handlePrint = () => {
    window.print();
  };

  const currentDate = new Date().toLocaleDateString('tr-TR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/75 backdrop-blur-md overflow-y-auto">
      {/* Yazdırma ve Kapatma Çubuğu (Yazdırmada Gizlenir) */}
      <div className="fixed top-4 right-4 z-50 flex items-center space-x-2 no-print">
        <button
          onClick={handlePrint}
          className="flex items-center space-x-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-sm shadow-xl shadow-indigo-500/25 transition-all cursor-pointer"
        >
          <Printer className="w-4 h-4" />
          <span>PDF Olarak Kaydet / Yazdır</span>
        </button>
        <button
          onClick={onClose}
          className="p-2.5 rounded-xl bg-white/90 dark:bg-[#183650] text-slate-700 dark:text-slate-200 hover:bg-white dark:hover:bg-[#1f2c4a] border border-slate-200/80 dark:border-white/10 shadow-xl transition-all cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Rapor Konteyneri - Tam A4 Vektörel Sayfalar */}
      <div className="w-full max-w-4xl my-auto py-8">
        <div id="printable-report" className="space-y-8 bg-slate-100/50 p-4 rounded-3xl">
          {/* ==================================================== */}
          {/* SAYFA 1: YÖNETİCİ & FİNANSAL PERFORMANS ÖZETİ        */}
          {/* ==================================================== */}
          <div className="print-page bg-white text-slate-900 p-8 sm:p-12 rounded-2xl shadow-xl flex flex-col justify-between border border-slate-200">
            <div>
              {/* Üst Kurumsal Başlık */}
              <div className="flex items-center justify-between border-b-2 border-blue-600 pb-5 mb-8">
                <div className="flex items-center space-x-3">
                  <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-blue-700 to-indigo-700 flex items-center justify-center text-white shadow-md">
                    <Truck className="w-7 h-7" />
                  </div>
                  <div>
                    <h1 className="text-2xl font-black tracking-tight text-blue-950">
                      SALKE LOJİSTİK
                    </h1>
                    <p className="text-xs uppercase tracking-widest font-semibold text-slate-500">
                      Operasyonel Taşımacılık & Filo Yönetimi
                    </p>
                  </div>
                </div>

                <div className="text-right">
                  <span className="inline-block px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-blue-50 text-blue-700 border border-blue-200 mb-1">
                    YÖNETİM KURULU ÖZETİ
                  </span>
                  <h2 className="text-lg font-bold text-slate-900">{selectedPeriodLabel}</h2>
                  <p className="text-xs text-slate-400">Rapor Tarihi: {currentDate}</p>
                </div>
              </div>

              {/* 4 Ana Kilit Finansal KPI */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8">
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Toplam Ciro</span>
                  <div className="text-xl sm:text-2xl font-black text-slate-900 mt-1">
                    {formatCurrency(stats.totalSatis)}
                  </div>
                  <span className="text-[11px] text-slate-500 mt-1 block">Brüt Operasyon Hacmi</span>
                </div>

                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Taşıma Maliyeti</span>
                  <div className="text-xl sm:text-2xl font-black text-slate-800 mt-1">
                    {formatCurrency(stats.totalAlis)}
                  </div>
                  <span className="text-[11px] text-slate-500 mt-1 block">Tedarikçi & Nakliye</span>
                </div>

                <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200">
                  <span className="text-xs font-bold text-emerald-800 uppercase tracking-wider">Net Faaliyet Kârı</span>
                  <div className="text-xl sm:text-2xl font-black text-emerald-700 mt-1">
                    {formatCurrency(stats.totalKar)}
                  </div>
                  <span className="text-[11px] font-semibold text-emerald-600 mt-1 block">
                    %{(stats.averageMargin * 100).toFixed(1)} Kâr Marjı
                  </span>
                </div>

                <div className="p-4 rounded-xl bg-blue-50 border border-blue-200">
                  <span className="text-xs font-bold text-blue-800 uppercase tracking-wider">Sevkiyat Adedi</span>
                  <div className="text-xl sm:text-2xl font-black text-blue-900 mt-1">
                    {formatNumber(stats.totalCount)}
                  </div>
                  <span className="text-[11px] font-semibold text-blue-600 mt-1 block">Tamamlanan İş</span>
                </div>
              </div>

              {/* Filo & Fatura Durumu Bantı */}
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 mb-8 flex flex-wrap items-center justify-around gap-4 text-center">
                <div>
                  <span className="text-xs font-medium text-slate-500 block">Fatura Kesilebilir</span>
                  <span className="text-lg font-bold text-emerald-600">{stats.faturaKesilebilirCount} Araç</span>
                  <span className="text-xs text-slate-400 block font-medium">({formatCurrency(stats.faturaKesilebilirTutar)})</span>
                </div>
                <div className="w-px h-8 bg-slate-200 hidden sm:block" />
                <div>
                  <span className="text-xs font-medium text-slate-500 block">Yoldaki Araçlar</span>
                  <span className="text-lg font-bold text-blue-600">{stats.yoldaCount} Araç</span>
                  <span className="text-xs text-slate-400 block font-medium">Aktif Transit</span>
                </div>
                <div className="w-px h-8 bg-slate-200 hidden sm:block" />
                <div>
                  <span className="text-xs font-medium text-slate-500 block">Teslim Edilenler</span>
                  <span className="text-lg font-bold text-purple-600">{stats.teslimEdildiCount} Araç</span>
                  <span className="text-xs text-slate-400 block font-medium">Varış Noktasında</span>
                </div>
              </div>

              {/* Personel Başarı & Katkı Tablosu */}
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
                            <td className="py-2 px-3 text-right text-slate-700">{formatCurrency(p.satis)}</td>
                            <td className="py-2 px-3 text-right font-bold text-emerald-700">{formatCurrency(p.kar)}</td>
                            <td className="py-2 px-3 text-right text-blue-700 font-bold">%{contribution.toFixed(1)}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            {/* Sayfa 1 Alt Dipnot */}
            <div className="pt-6 border-t border-slate-200 text-slate-400 text-[10px] flex justify-between items-center">
              <span>Salke Lojistik Operasyonel Faaliyet Raporu • Sayfa 1 / 2</span>
              <span>Gizli & Ticari Sır Niteliğindedir</span>
            </div>
          </div>

          {/* ==================================================== */}
          {/* SAYFA 2: STRATEJİK ROTALAR, MÜŞTERİLER & RİSK ANALİZİ */}
          {/* ==================================================== */}
          <div className="print-page bg-white text-slate-900 p-8 sm:p-12 rounded-2xl shadow-xl flex flex-col justify-between border border-slate-200">
            <div>
              {/* Sayfa 2 Başlık */}
              <div className="flex items-center justify-between border-b-2 border-indigo-600 pb-4 mb-6">
                <div>
                  <h2 className="text-xl font-black text-slate-900">STRATEJİK OPERASYON ANALİZİ</h2>
                  <p className="text-xs text-slate-500">Güzergâh kârlılığı, kurumsal müşteri hacmi ve risk takibi</p>
                </div>
                <div className="text-right">
                  <span className="text-xs font-bold text-indigo-700 bg-indigo-50 px-3 py-1 rounded-full border border-indigo-200">
                    BÖLÜM 2 / 2
                  </span>
                </div>
              </div>

              {/* 1. En Kârlı 5 Rota */}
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
                            <td className="py-2 px-3 text-right text-slate-700">{formatCurrency(r.satis)}</td>
                            <td className="py-2 px-3 text-right font-bold text-emerald-700">{formatCurrency(r.kar)}</td>
                            <td className="py-2 px-3 text-right text-blue-700 font-bold">%{margin.toFixed(1)}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* 2. En Çok Araç Çıkaran Müşteriler (İlk 5) */}
              <div className="mb-6">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800 mb-3 flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-blue-600" /> En Yüksek Hacimli Kurumsal Müşteriler
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                  {topCompanies.slice(0, 5).map((c, i) => (
                    <div key={c.name} className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-center">
                      <span className="text-[10px] font-bold text-slate-400 block">#{i + 1} MÜŞTERİ</span>
                      <span className="text-xs font-bold text-slate-900 block truncate mt-0.5" title={c.name}>
                        {c.name}
                      </span>
                      <span className="text-xs font-extrabold text-blue-700 block mt-1">
                        {c.count} Sevkiyat
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* 3. Risk ve Düşük Marj Analizi */}
              <div className="p-4 rounded-xl bg-amber-50/70 border border-amber-200 mb-8">
                <div className="flex items-start space-x-3">
                  <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                  <div className="text-xs text-amber-950 space-y-1">
                    <span className="font-bold uppercase tracking-wider block">Kârlılık & Risk Denetimi:</span>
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

              {/* Yönetici İmza & Onay Alanı */}
              <div className="pt-6 border-t border-slate-200">
                <div className="grid grid-cols-2 gap-8 text-center">
                  <div className="border border-slate-200 rounded-xl p-4 h-28 flex flex-col justify-between">
                    <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                      Raporu Hazırlayan (Operasyon)
                    </span>
                    <span className="text-xs text-slate-400 font-medium italic">İmza & Kaşe</span>
                  </div>
                  <div className="border border-slate-200 rounded-xl p-4 h-28 flex flex-col justify-between">
                    <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                      Yönetim Onayı (Genel Müdürlük)
                    </span>
                    <span className="text-xs text-slate-400 font-medium italic">İmza & Tarih</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Sayfa 2 Alt Dipnot */}
            <div className="pt-6 border-t border-slate-200 text-slate-400 text-[10px] flex justify-between items-center">
              <span>Salke Lojistik Operasyonel Faaliyet Raporu • Sayfa 2 / 2</span>
              <span>www.salke.com.tr • Otomasyon Portalı</span>
            </div>
          </div>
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
          .no-print {
            display: none !important;
          }
        }
      `}</style>
    </div>
  );
}
