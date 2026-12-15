'use client';

import React, { useState } from 'react';
import { Shipment, User } from '@/lib/types';
import { formatCurrency, formatDate, getStatusBadge, normalizePersonnel } from '@/lib/utils';
import {
  X,
  Copy,
  Check,
  MessageCircle,
  Truck,
  Building2,
  Calendar,
  MapPin,
  ArrowRight,
  Receipt,
  User as UserIcon,
  Phone,
  CheckCircle2,
  FileCheck,
  FileText,
} from 'lucide-react';
import { getDocumentsForPlate, normalizePlate } from '@/lib/documents';
import { DriverDocument } from '@/lib/types';

interface ShipmentDetailModalProps {
  shipment: Shipment | null;
  currentUser?: User | null;
  onClose: () => void;
  onEdit: (shipment: Shipment) => void;
  onManageDocuments?: (shipment: Shipment) => void;
  plateDocumentsMap?: Map<string, DriverDocument[]>;
}

export default function ShipmentDetailModal({
  shipment,
  currentUser,
  onClose,
  onEdit,
  onManageDocuments,
  plateDocumentsMap,
}: ShipmentDetailModalProps) {
  const [copied, setCopied] = useState(false);

  if (!shipment) return null;

  const canModify =
    currentUser?.role === 'admin' ||
    normalizePersonnel(currentUser?.username) === normalizePersonnel(shipment.personel);

  const badge = getStatusBadge(shipment.arac_durumu);
  const normPlate = normalizePlate(shipment.plaka);
  const docs = (normPlate && plateDocumentsMap?.get(normPlate)) || (shipment.evraklar && shipment.evraklar.length > 0 ? shipment.evraklar : getDocumentsForPlate(shipment.plaka));

  const cleanPhone = shipment.tel ? shipment.tel.replace(/\D/g, '') : '';
  const waPhone = cleanPhone.startsWith('0')
    ? '90' + cleanPhone.slice(1)
    : cleanPhone.startsWith('90')
    ? cleanPhone
    : '90' + cleanPhone;

  const waMessage = encodeURIComponent(
    `Merhaba ${shipment.surucu || 'Kaptan'},\nSalke Lojistik sevkiyat detayınız:\nFirma: ${shipment.firma_ismi}\nRota: ${shipment.alinan_il} ${shipment.alinan_ilce || ''} -> ${shipment.teslim_il} ${shipment.teslim_ilce || ''}\nPlaka: ${shipment.plaka}\nTarih: ${formatDate(shipment.tarih)}\nİyi yolculuklar dileriz.`
  );

  const handleCopy = () => {
    const text = `SALKE LOJİSTİK SEVKİYAT BİLGİSİ
ID: ${shipment.id}
Tarih: ${formatDate(shipment.tarih)}
Personel: ${shipment.personel}
Müşteri: ${shipment.firma_ismi}
Çıkış: ${shipment.alinan_il} ${shipment.alinan_ilce || ''}
Varış: ${shipment.teslim_il} ${shipment.teslim_ilce || ''}
Araç/Yük: ${shipment.arac_tipi} / ${shipment.yuk_tipi}
Plaka: ${shipment.plaka || '-'}
Sürücü: ${shipment.surucu || '-'} (${shipment.tel || '-'})
Tedarikçi: ${shipment.tedarikci || '-'}
İrsaliye/Fatura: ${shipment.irs_fatura_detay || '-'}
Durum: ${shipment.arac_durumu}
Alış: ${formatCurrency(shipment.alis)}
Satış: ${formatCurrency(shipment.satis)}
Net Kâr: ${formatCurrency(shipment.kar)} (%${(shipment.oran * 100).toFixed(1)})`;

    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/70 backdrop-blur-md flex items-center justify-center p-3 sm:p-4 animate-fadeIn">
      <div className="bg-white dark:bg-[#0f172a] border border-slate-200/80 dark:border-white/10 rounded-3xl shadow-2xl w-full max-w-2xl overflow-hidden transition-all duration-200">
        {/* Başlık */}
        <div className="p-4 sm:p-5 border-b border-slate-100 dark:border-slate-800/80 flex items-center justify-between bg-slate-50/60 dark:bg-[#090d16]/60">
          <div className="flex items-center space-x-3">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-indigo-600 via-indigo-500 to-sky-500 text-white flex items-center justify-center shadow-lg shadow-indigo-500/25 border border-white/20 shrink-0">
              <Truck className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
                  Sevkiyat Detay Kartı
                </h3>
                <span className="text-xs font-mono font-bold px-2 py-0.5 rounded-lg bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border border-indigo-500/20">
                  #{shipment.id}
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 font-medium flex items-center space-x-2">
                <span>{formatDate(shipment.tarih)}</span>
                <span>•</span>
                <span>Operatör: <strong className="text-slate-800 dark:text-slate-200">{shipment.personel}</strong></span>
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#162036] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* İçerik */}
        <div className="p-5 sm:p-6 space-y-4 max-h-[75vh] overflow-y-auto">
          {/* Durum ve Müşteri */}
          <div className="flex flex-wrap items-center justify-between gap-3 p-4 bg-slate-50/80 dark:bg-[#090d16]/70 rounded-2xl border border-slate-200/80 dark:border-slate-800">
            <div>
              <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block flex items-center">
                <Building2 className="w-3 h-3 mr-1 text-indigo-400" /> Müşteri Firma
              </span>
              <h4 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white mt-0.5">
                {shipment.firma_ismi}
              </h4>
            </div>
            <span className={`inline-flex items-center px-3 py-1.5 rounded-xl text-xs font-bold border shadow-xs ${badge.bg} ${badge.text} ${badge.border}`}>
              <span className={`w-2 h-2 rounded-full mr-2 ${badge.dot}`} />
              {badge.label}
            </span>
          </div>

          {/* Rota */}
          <div className="p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/50 dark:bg-[#090d16]/50 space-y-2">
            <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider block flex items-center">
              <MapPin className="w-3.5 h-3.5 mr-1 text-indigo-400" /> Sevkiyat Güzergahı
            </span>
            <div className="flex flex-wrap items-center gap-2 sm:gap-4 text-slate-800 dark:text-slate-200 font-semibold text-sm">
              <div className="flex items-center space-x-1.5 bg-emerald-500/10 px-3 py-1.5 rounded-xl border border-emerald-500/20 text-emerald-800 dark:text-emerald-300">
                <MapPin className="w-4 h-4 text-emerald-500" />
                <span>{shipment.alinan_il} {shipment.alinan_ilce && `(${shipment.alinan_ilce})`}</span>
              </div>
              <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
              <div className="flex items-center space-x-1.5 bg-rose-500/10 px-3 py-1.5 rounded-xl border border-rose-500/20 text-rose-800 dark:text-rose-300">
                <MapPin className="w-4 h-4 text-rose-500" />
                <span>{shipment.teslim_il} {shipment.teslim_ilce && `(${shipment.teslim_ilce})`}</span>
              </div>
            </div>
          </div>

          {/* Araç & Sürücü Bilgileri */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 p-4 bg-slate-50/60 dark:bg-[#090d16]/60 rounded-2xl border border-slate-200/80 dark:border-slate-800 text-xs">
            <div>
              <span className="text-slate-400 block font-medium">Araç / Yük</span>
              <span className="font-semibold text-slate-900 dark:text-slate-100 text-sm">
                {shipment.arac_tipi} / {shipment.yuk_tipi}
              </span>
            </div>
            <div>
              <span className="text-slate-400 block font-medium">Plaka</span>
              <span className="font-mono font-bold text-slate-900 dark:text-slate-100 text-sm uppercase">
                {shipment.plaka || '-'}
              </span>
            </div>
            <div>
              <span className="text-slate-400 block font-medium">Sürücü</span>
              <span className="font-semibold text-slate-900 dark:text-slate-100 text-sm">
                {shipment.surucu || '-'}
              </span>
            </div>
            <div>
              <span className="text-slate-400 block font-medium">Telefon</span>
              <span className="font-mono text-slate-900 dark:text-slate-100 text-sm">
                {shipment.tel || '-'}
              </span>
            </div>
            <div>
              <span className="text-slate-400 block font-medium">Tedarikçi (Nakliyeci)</span>
              <span className="font-semibold text-slate-900 dark:text-slate-100 text-sm">
                {shipment.tedarikci || '-'}
              </span>
            </div>
            <div>
              <span className="text-slate-400 block font-medium">Operatör</span>
              <span className="font-semibold text-slate-900 dark:text-slate-100 text-sm">
                {shipment.personel}
              </span>
            </div>
          </div>

          {/* İrsaliye & Fatura Notları */}
          {shipment.irs_fatura_detay && (
            <div className="p-3.5 bg-amber-500/10 dark:bg-amber-950/20 border border-amber-500/25 rounded-2xl text-xs text-amber-900 dark:text-amber-200">
              <span className="font-semibold block mb-0.5 flex items-center">
                <Receipt className="w-3.5 h-3.5 mr-1 text-amber-500" /> İrsaliye / Fatura Notu:
              </span>
              <p className="font-medium">{shipment.irs_fatura_detay}</p>
            </div>
          )}

          {/* Şoför & Araç Evrakları (Ehliyet, Ruhsat) */}
          <div className="p-3.5 bg-slate-50/80 dark:bg-[#090d16]/80 rounded-2xl border border-slate-200/80 dark:border-slate-800 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center">
                <FileCheck className="w-3.5 h-3.5 mr-1 text-emerald-500" /> Şoför & Araç Evrakları ({docs.length})
              </span>
              {onManageDocuments && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onManageDocuments(shipment);
                  }}
                  className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                >
                  {docs.length > 0 ? 'Evrakları Aç / İncele' : '+ Evrak Yükle'}
                </button>
              )}
            </div>
            {docs.length > 0 ? (
              <div className="flex flex-wrap gap-2 pt-1">
                {docs.map((d) => (
                  <span
                    key={d.id}
                    className="inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-xl bg-white dark:bg-[#162036] border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 shadow-xs"
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                    <span className="capitalize font-bold text-indigo-600 dark:text-indigo-400">{d.type}:</span>
                    <span className="truncate max-w-[140px]">{d.name}</span>
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-400">
                Bu plakaya / sevkiyata ait henüz yüklenmiş evrak bulunmuyor.
              </p>
            )}
          </div>

          {/* Finansal Analiz Bilanço */}
          <div className="p-4 sm:p-5 bg-gradient-to-br from-indigo-500/5 via-slate-50/50 to-emerald-500/5 dark:from-[#090d16] dark:via-[#0f172a] dark:to-[#090d16] rounded-2xl border border-slate-200/80 dark:border-white/10 space-y-3">
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider block flex items-center">
              <Receipt className="w-3.5 h-3.5 mr-1 text-indigo-400" /> Finansal Bilanço & Kârlılık
            </span>
            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="p-3 bg-white dark:bg-[#162036] rounded-xl border border-slate-200/80 dark:border-slate-800 shadow-xs">
                <span className="text-[11px] text-slate-400 font-medium block">Maliyet (Alış)</span>
                <span className="text-sm sm:text-base font-bold text-slate-700 dark:text-slate-200 tabular-nums font-mono">
                  {formatCurrency(shipment.alis)}
                </span>
              </div>
              <div className="p-3 bg-white dark:bg-[#162036] rounded-xl border border-slate-200/80 dark:border-slate-800 shadow-xs">
                <span className="text-[11px] text-indigo-500 dark:text-indigo-400 font-medium block">Ciro (Satış)</span>
                <span className="text-sm sm:text-base font-extrabold text-indigo-600 dark:text-indigo-400 tabular-nums font-mono">
                  {formatCurrency(shipment.satis)}
                </span>
              </div>
              <div className="p-3 bg-white dark:bg-[#162036] rounded-xl border border-emerald-500/30 dark:border-emerald-500/30 shadow-xs bg-emerald-500/5">
                <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-bold block">Net Kâr</span>
                <span className="text-sm sm:text-base font-extrabold text-emerald-600 dark:text-emerald-400 tabular-nums font-mono">
                  {formatCurrency(shipment.kar)}
                </span>
                <span className="text-[10px] text-emerald-700 dark:text-emerald-400 font-semibold block mt-0.5 tabular-nums">
                  %{(shipment.oran * 100).toFixed(1)} marj
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Alt Aksiyon Butonları */}
        <div className="p-4 sm:p-5 border-t border-slate-100 dark:border-slate-800/80 flex flex-wrap items-center justify-between gap-3 bg-slate-50/60 dark:bg-[#090d16]/60">
          <div className="flex items-center space-x-2">
            {/* WhatsApp Butonu */}
            {cleanPhone && (
              <a
                href={`https://wa.me/${waPhone}?text=${waMessage}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center space-x-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl bg-emerald-600 hover:bg-emerald-500 active:bg-emerald-700 text-white shadow-md shadow-emerald-600/20 transition-all cursor-pointer"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                <span>Sürücüye WhatsApp</span>
              </a>
            )}

            {/* Kopyala */}
            <button
              type="button"
              onClick={handleCopy}
              className={`inline-flex items-center space-x-1.5 px-3 py-2 text-xs font-medium rounded-xl border transition-all cursor-pointer ${
                copied
                  ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-600 dark:text-emerald-400 font-bold'
                  : 'border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#162036] text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#1f2c4a]'
              }`}
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Kopyalandı!' : 'Özeti Kopyala'}</span>
            </button>
          </div>

          <div className="flex items-center space-x-2">
            {onManageDocuments && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onManageDocuments(shipment);
                }}
                className={`inline-flex items-center space-x-1.5 px-3 py-2 text-xs font-semibold rounded-xl border transition-all cursor-pointer ${
                  docs.length > 0
                    ? 'border-emerald-500/30 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                    : 'border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#162036] text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#1f2c4a]'
                }`}
              >
                {docs.length > 0 ? (
                  <FileCheck className="w-3.5 h-3.5 text-emerald-500" />
                ) : (
                  <FileText className="w-3.5 h-3.5 text-slate-400" />
                )}
                <span>Evraklar ({docs.length})</span>
              </button>
            )}
            {canModify && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onEdit(shipment);
                }}
                className="px-4 py-2 text-xs font-semibold rounded-xl bg-indigo-600 hover:bg-indigo-500 active:bg-indigo-700 text-white shadow-md shadow-indigo-600/20 transition-all cursor-pointer"
              >
                Düzenle
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#162036] text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#1f2c4a] transition-all cursor-pointer"
            >
              Kapat
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
