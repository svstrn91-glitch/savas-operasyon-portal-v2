'use client';

import React from 'react';
import { Shipment } from '@/lib/types';
import { formatCurrency, formatDate, getStatusBadge } from '@/lib/utils';
import {
  X,
  Printer,
  Copy,
  MessageCircle,
  Truck,
  Building2,
  Calendar,
  MapPin,
  ArrowRight,
  Receipt,
  User as UserIcon,
  Phone,
} from 'lucide-react';

interface ShipmentDetailModalProps {
  shipment: Shipment | null;
  onClose: () => void;
  onEdit: (shipment: Shipment) => void;
}

export default function ShipmentDetailModal({
  shipment,
  onClose,
  onEdit,
}: ShipmentDetailModalProps) {
  if (!shipment) return null;

  const badge = getStatusBadge(shipment.arac_durumu);

  const cleanPhone = shipment.tel ? shipment.tel.replace(/\D/g, '') : '';
  const waPhone = cleanPhone.startsWith('0') ? '90' + cleanPhone.slice(1) : (cleanPhone.startsWith('90') ? cleanPhone : '90' + cleanPhone);

  const waMessage = encodeURIComponent(
    `Merhaba ${shipment.surucu || 'Kaptan'},\nSalke Lojistik sevkiyat detayınız:\nFirma: ${shipment.firma_ismi}\nRota: ${shipment.alinan_il} ${shipment.alinan_ilce} -> ${shipment.teslim_il} ${shipment.teslim_ilce}\nPlaka: ${shipment.plaka}\nTarih: ${formatDate(shipment.tarih)}\nİyi yolculuklar dileriz.`
  );

  const handleCopy = () => {
    const text = `SALKE LOJİSTİK SEVKİYAT BİLGİSİ
ID: ${shipment.id}
Tarih: ${formatDate(shipment.tarih)}
Personel: ${shipment.personel}
Müşteri: ${shipment.firma_ismi}
Çıkış: ${shipment.alinan_il} ${shipment.alinan_ilce}
Varış: ${shipment.teslim_il} ${shipment.teslim_ilce}
Araç/Yük: ${shipment.arac_tipi} / ${shipment.yuk_tipi}
Plaka: ${shipment.plaka}
Sürücü: ${shipment.surucu} (${shipment.tel})
Tedarikçi: ${shipment.tedarikci}
İrsaliye/Fatura: ${shipment.irs_fatura_detay}
Durum: ${shipment.arac_durumu}
Alış: ${formatCurrency(shipment.alis)}
Satış: ${formatCurrency(shipment.satis)}
Net Kâr: ${formatCurrency(shipment.kar)} (%${(shipment.oran * 100).toFixed(1)})`;

    navigator.clipboard.writeText(text);
    alert('Sevkiyat bilgileri panoya kopyalandı!');
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden animate-fadeIn transition-colors">
        {/* Başlık */}
        <div className="p-4 sm:p-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50/50 dark:bg-slate-800/40">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-md shadow-blue-500/20">
              <Truck className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Sevkiyat Kartı
                </h3>
                <span className="text-xs font-mono px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-semibold">
                  {shipment.id}
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {formatDate(shipment.tarih)} - Operatör: {shipment.personel}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* İçerik */}
        <div className="p-5 space-y-4 max-h-[75vh] overflow-y-auto">
          {/* Durum ve Müşteri */}
          <div className="flex flex-wrap items-center justify-between gap-2 p-3.5 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-200 dark:border-slate-700">
            <div>
              <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">
                Müşteri Firma
              </span>
              <h4 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                {shipment.firma_ismi}
              </h4>
            </div>
            <span className={`inline-flex items-center px-3 py-1 rounded-lg text-xs font-bold border ${badge.bg} ${badge.text} ${badge.border}`}>
              <span className={`w-2 h-2 rounded-full mr-2 ${badge.dot}`} />
              {badge.label}
            </span>
          </div>

          {/* Rota */}
          <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/30 space-y-2">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block">
              Sevkiyat Güzergahı
            </span>
            <div className="flex items-center space-x-3 text-slate-800 dark:text-slate-200 font-semibold">
              <div className="flex items-center space-x-1.5">
                <MapPin className="w-4 h-4 text-emerald-500" />
                <span>{shipment.alinan_il} {shipment.alinan_ilce && `(${shipment.alinan_ilce})`}</span>
              </div>
              <ArrowRight className="w-4 h-4 text-slate-400" />
              <div className="flex items-center space-x-1.5">
                <MapPin className="w-4 h-4 text-rose-500" />
                <span>{shipment.teslim_il} {shipment.teslim_ilce && `(${shipment.teslim_ilce})`}</span>
              </div>
            </div>
          </div>

          {/* Araç & Sürücü Bilgileri */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 p-3.5 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-200 dark:border-slate-700 text-xs">
            <div>
              <span className="text-slate-400 block">Araç / Yük</span>
              <span className="font-semibold text-slate-800 dark:text-slate-200">
                {shipment.arac_tipi} / {shipment.yuk_tipi}
              </span>
            </div>
            <div>
              <span className="text-slate-400 block">Plaka</span>
              <span className="font-mono font-bold text-slate-800 dark:text-slate-200">
                {shipment.plaka || '-'}
              </span>
            </div>
            <div>
              <span className="text-slate-400 block">Sürücü</span>
              <span className="font-semibold text-slate-800 dark:text-slate-200">
                {shipment.surucu || '-'}
              </span>
            </div>
            <div>
              <span className="text-slate-400 block">Telefon</span>
              <span className="font-mono text-slate-800 dark:text-slate-200">
                {shipment.tel || '-'}
              </span>
            </div>
            <div>
              <span className="text-slate-400 block">Tedarikçi</span>
              <span className="font-semibold text-slate-800 dark:text-slate-200">
                {shipment.tedarikci || '-'}
              </span>
            </div>
            <div>
              <span className="text-slate-400 block">Personel</span>
              <span className="font-semibold text-slate-800 dark:text-slate-200">
                {shipment.personel}
              </span>
            </div>
          </div>

          {/* İrsaliye & Fatura Notları */}
          {shipment.irs_fatura_detay && (
            <div className="p-3 bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/40 rounded-xl text-xs text-amber-900 dark:text-amber-200">
              <span className="font-semibold block mb-0.5">İrsaliye / Fatura Notu:</span>
              <p>{shipment.irs_fatura_detay}</p>
            </div>
          )}

          {/* Finansal Analiz */}
          <div className="p-4 bg-gradient-to-br from-blue-50/50 to-emerald-50/50 dark:from-slate-800 dark:to-slate-800/80 rounded-xl border border-slate-200 dark:border-slate-700 space-y-3">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block">
              Finansal Bilanço
            </span>
            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="p-2.5 bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800">
                <span className="text-[11px] text-slate-400 block">Maliyet (Alış)</span>
                <span className="text-sm font-bold text-slate-700 dark:text-slate-300">
                  {formatCurrency(shipment.alis)}
                </span>
              </div>
              <div className="p-2.5 bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800">
                <span className="text-[11px] text-slate-400 block">Ciro (Satış)</span>
                <span className="text-sm font-bold text-blue-600 dark:text-blue-400">
                  {formatCurrency(shipment.satis)}
                </span>
              </div>
              <div className="p-2.5 bg-white dark:bg-slate-900 rounded-lg border border-emerald-200 dark:border-emerald-800">
                <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold block">Net Kâr</span>
                <span className="text-sm font-bold text-emerald-600 dark:text-emerald-400">
                  {formatCurrency(shipment.kar)}
                </span>
                <span className="text-[10px] text-emerald-700 dark:text-emerald-300 block">
                  %{(shipment.oran * 100).toFixed(1)} marj
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Alt Aksiyon Butonları */}
        <div className="p-4 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 bg-slate-50/50 dark:bg-slate-800/40">
          <div className="flex items-center space-x-2">
            {/* WhatsApp Butonu */}
            {cleanPhone && (
              <a
                href={`https://wa.me/${waPhone}?text=${waMessage}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center space-x-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm transition-colors"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                <span>Sürücüye WhatsApp</span>
              </a>
            )}

            {/* Kopyala */}
            <button
              onClick={handleCopy}
              className="inline-flex items-center space-x-1 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50"
            >
              <Copy className="w-3.5 h-3.5" />
              <span>Kopyala</span>
            </button>
          </div>

          <div className="flex items-center space-x-2">
            <button
              onClick={() => {
                onClose();
                onEdit(shipment);
              }}
              className="px-4 py-1.5 text-xs font-semibold rounded-lg bg-blue-600 hover:bg-blue-700 text-white shadow-sm"
            >
              Düzenle
            </button>
            <button
              onClick={onClose}
              className="px-3.5 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300"
            >
              Kapat
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
