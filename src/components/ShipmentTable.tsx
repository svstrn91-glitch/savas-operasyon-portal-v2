'use client';

import React, { useState } from 'react';
import { Shipment, ShipmentStatus, User } from '@/lib/types';
import { formatCurrency, formatDate, getStatusBadge, normalizePersonnel } from '@/lib/utils';
import {
  Edit3,
  Trash2,
  Eye,
  ArrowRight,
  Phone,
  ChevronLeft,
  ChevronRight,
  FileText,
  FileCheck,
  User as UserIcon,
  Copy,
  Check,
  MessageSquare,
} from 'lucide-react';
import { getDocumentsForPlate, normalizePlate } from '@/lib/documents';
import { DriverDocument } from '@/lib/types';

interface ShipmentTableProps {
  shipments: Shipment[];
  currentUser: User | null;
  onEdit: (shipment: Shipment) => void;
  onDelete: (shipment: Shipment) => void;
  onViewDetail: (shipment: Shipment) => void;
  onManageDocuments?: (shipment: Shipment) => void;
  onStatusChange: (shipmentId: string, newStatus: ShipmentStatus) => void;
  currentPage: number;
  pageSize: number;
  totalCount: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (size: number) => void;
  plateDocumentsMap?: Map<string, DriverDocument[]>;
}

export default function ShipmentTable({
  shipments,
  currentUser,
  onEdit,
  onDelete,
  onViewDetail,
  onManageDocuments,
  onStatusChange,
  currentPage,
  pageSize,
  totalCount,
  onPageChange,
  onPageSizeChange,
  plateDocumentsMap,
}: ShipmentTableProps) {
  const [activeStatusMenuId, setActiveStatusMenuId] = useState<string | null>(null);
  const [copiedPlaka, setCopiedPlaka] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopyPlaka = (plaka: string) => {
    if (!plaka || plaka === '-') return;
    navigator.clipboard.writeText(plaka);
    setCopiedPlaka(plaka);
    setTimeout(() => setCopiedPlaka(null), 2000);
  };

  const handleCopyId = (id: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    if (!id) return;
    navigator.clipboard.writeText(id);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const statuses: ShipmentStatus[] = [
    'FATURA KESİLEBİLİR',
    'TESLİM EDİLDİ',
    'YOLDA',
    'YÜKLEME YERİNDE',
    'BEKLESİN FATURASI',
  ];

  const totalPages = Math.ceil(totalCount / pageSize) || 1;
  const isAdmin = currentUser?.role === 'admin';

  return (
    <div className="bg-white dark:bg-[#112233] border border-slate-200/80 dark:border-white/10 rounded-2xl shadow-xs overflow-hidden transition-colors">
      {/* Tablo Üst Başlık Bilgisi */}
      <div className="p-4 sm:p-5 border-b border-slate-200/80 dark:border-slate-800/80 flex flex-wrap items-center justify-between gap-3 bg-slate-50/60 dark:bg-[#0b1622]/50">
        <div>
          <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center">
            <span className="w-2 h-2 rounded-full bg-indigo-500 mr-2" />
            Sevkiyat İş Listesi
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 font-medium">
            Mevcut filtrelerle eşleşen <span className="font-bold text-slate-800 dark:text-slate-200 tabular-nums">{totalCount}</span> sevkiyat listeleniyor.
          </p>
        </div>

        {/* Sayfa Boyutu Seçici */}
        <div className="flex items-center space-x-2 text-xs text-slate-500 dark:text-slate-400">
          <span>Sayfa başına:</span>
          <select
            value={pageSize}
            onChange={(e) => onPageSizeChange(Number(e.target.value))}
            className="px-2.5 py-1.5 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#183650] text-slate-800 dark:text-slate-100 font-semibold focus:outline-none focus:border-indigo-500 cursor-pointer"
          >
            <option value={25}>25</option>
            <option value={50}>50</option>
            <option value={100}>100</option>
          </select>
        </div>
      </div>

      {/* Tablo Alanı */}
      <div className="overflow-x-auto max-h-[720px] overflow-y-auto">
        <table className="w-full text-left text-xs border-collapse">
          <thead className="sticky top-0 z-10 backdrop-blur-md">
            <tr className="bg-slate-50/95 dark:bg-[#0b1622]/95 border-b border-slate-200/80 dark:border-slate-800 text-slate-500 dark:text-slate-400 font-semibold uppercase tracking-wider text-[11px] shadow-xs">
              <th className="py-3 px-3.5 whitespace-nowrap">Sevkiyat No</th>
              <th className="py-3 px-3 whitespace-nowrap">Tarih</th>
              <th className="py-3 px-3 whitespace-nowrap">Personel</th>
              <th className="py-3 px-3.5 min-w-[200px]">Müşteri Firma</th>
              <th className="py-3 px-3 min-w-[180px]">Güzergah (Çıkış ➔ Varış)</th>
              <th className="py-3 px-3 whitespace-nowrap">Araç & Yük</th>
              <th className="py-3 px-3 min-w-[150px]">Plaka & Sürücü</th>
              <th className="py-3 px-3 text-right whitespace-nowrap">Alış (Maliyet)</th>
              <th className="py-3 px-3 text-right whitespace-nowrap">Satış (Ciro)</th>
              <th className="py-3 px-3 text-right whitespace-nowrap">Net Kâr / Marj</th>
              <th className="py-3 px-3 text-center whitespace-nowrap">Durum (Statü)</th>
              <th className="py-3 px-3 text-center whitespace-nowrap">İşlemler</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
            {shipments.length === 0 ? (
              <tr>
                <td colSpan={12} className="py-12 text-center text-slate-400 dark:text-slate-500">
                  <div className="flex flex-col items-center justify-center space-y-2">
                    <FileText className="w-8 h-8 text-slate-300 dark:text-slate-600" />
                    <p className="text-sm font-semibold">Seçili kriterlere uygun sevkiyat bulunamadı.</p>
                    <p className="text-xs">Filtreleri sıfırlayarak tekrar deneyebilirsiniz.</p>
                  </div>
                </td>
              </tr>
            ) : (
              shipments.map((s) => {
                const badge = getStatusBadge(s.arac_durumu);
                const isOwner =
                  normalizePersonnel(currentUser?.username) === normalizePersonnel(s.personel);
                const canModify = isAdmin || isOwner;
                const normPlate = normalizePlate(s.plaka);
                const plateDocs = (normPlate && plateDocumentsMap?.get(normPlate)) || (s.evraklar && s.evraklar.length > 0 ? s.evraklar : getDocumentsForPlate(s.plaka));
                const docCount = plateDocs.length;

                return (
                  <tr
                    key={s.id}
                    className="hover:bg-indigo-50/25 dark:hover:bg-[#183650]/60 transition-colors group"
                  >
                    {/* Sevkiyat No */}
                    <td className="py-3 px-3.5 whitespace-nowrap">
                      <div className="flex items-center space-x-1">
                        <button
                          type="button"
                          onClick={() => onViewDetail(s)}
                          className="font-mono text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-300 hover:underline cursor-pointer tracking-tight"
                          title="Sevkiyat detayını görüntüle"
                        >
                          {s.id || '-'}
                        </button>
                        {s.id && (
                          <button
                            type="button"
                            onClick={(e) => handleCopyId(s.id, e)}
                            title={copiedId === s.id ? 'Kopyalandı!' : 'Sevkiyat No Kopyala'}
                            className="text-slate-400 hover:text-indigo-500 transition-colors cursor-pointer shrink-0 p-0.5 opacity-60 hover:opacity-100"
                          >
                            {copiedId === s.id ? (
                              <Check className="w-3 h-3 text-emerald-500" />
                            ) : (
                              <Copy className="w-2.5 h-2.5" />
                            )}
                          </button>
                        )}
                      </div>
                    </td>

                    {/* Tarih */}
                    <td className="py-3 px-3 whitespace-nowrap font-medium text-slate-700 dark:text-slate-300 tabular-nums">
                      {formatDate(s.tarih)}
                    </td>

                    {/* Personel */}
                    <td className="py-3 px-3 whitespace-nowrap">
                      <span className="inline-flex items-center px-2 py-0.5 rounded-lg text-[11px] font-semibold bg-slate-100 dark:bg-[#183650] text-slate-700 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700/60">
                        <UserIcon className="w-2.5 h-2.5 mr-1 text-indigo-400" />
                        {s.personel}
                      </span>
                    </td>

                    {/* Müşteri Firma */}
                    <td className="py-3 px-3.5">
                      <div className="font-semibold text-slate-900 dark:text-slate-100 line-clamp-1" title={s.firma_ismi}>
                        {s.firma_ismi}
                      </div>
                      {s.irs_fatura_detay && (
                        <div className="text-[10px] text-slate-400 line-clamp-1 italic mt-0.5">
                          {s.irs_fatura_detay}
                        </div>
                      )}
                    </td>

                    {/* Güzergah */}
                    <td className="py-3 px-3">
                      <div className="flex items-center space-x-1.5 text-slate-700 dark:text-slate-300 font-medium">
                        <span className="truncate max-w-[85px]" title={s.alinan_il}>
                          {s.alinan_il}
                        </span>
                        <ArrowRight className="w-3 h-3 text-slate-400 shrink-0" />
                        <span className="truncate max-w-[85px]" title={s.teslim_il}>
                          {s.teslim_il}
                        </span>
                      </div>
                      {(s.alinan_ilce || s.teslim_ilce) && (
                        <div className="text-[10px] text-slate-400 mt-0.5 truncate">
                          {s.alinan_ilce || '-'} ➔ {s.teslim_ilce || '-'}
                        </div>
                      )}
                    </td>

                    {/* Araç & Yük Tipi */}
                    <td className="py-3 px-3 whitespace-nowrap">
                      <div className="font-medium text-slate-800 dark:text-slate-200">
                        {s.arac_tipi}
                      </div>
                      <div className="text-[10px] text-slate-500 dark:text-slate-400">
                        {s.yuk_tipi}
                      </div>
                    </td>

                    {/* Plaka & Sürücü */}
                    <td className="py-3 px-3">
                      <div className="flex items-center space-x-1">
                        <span className="font-mono font-medium text-slate-800 dark:text-slate-200 truncate max-w-[105px] uppercase">
                          {s.plaka || '-'}
                        </span>
                        {s.plaka && s.plaka !== '-' && (
                          <button
                            type="button"
                            onClick={() => handleCopyPlaka(s.plaka)}
                            title={copiedPlaka === s.plaka ? 'Plaka kopyalandı!' : 'Plakayı Kopyala'}
                            className="text-slate-400 hover:text-indigo-500 transition-colors cursor-pointer shrink-0 p-0.5"
                          >
                            {copiedPlaka === s.plaka ? (
                              <Check className="w-3 h-3 text-emerald-500" />
                            ) : (
                              <Copy className="w-2.5 h-2.5" />
                            )}
                          </button>
                        )}
                      </div>
                      <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate max-w-[130px] flex items-center mt-0.5">
                        <span className="truncate">{s.surucu || '-'}</span>
                        {s.tel && (
                          <div className="inline-flex items-center space-x-1 ml-1.5 shrink-0">
                            <a
                              href={`tel:${s.tel.replace(/[^+\d]/g, '')}`}
                              title={`Ara: ${s.tel}`}
                              className="text-indigo-500 hover:text-indigo-400"
                            >
                              <Phone className="w-2.5 h-2.5 inline" />
                            </a>
                            {(() => {
                              const cleanPhone = s.tel.replace(/\D/g, '');
                              const waPhone = cleanPhone.startsWith('0')
                                ? '90' + cleanPhone.slice(1)
                                : cleanPhone.startsWith('90')
                                ? cleanPhone
                                : '90' + cleanPhone;
                              return (
                                <a
                                  href={`https://wa.me/${waPhone}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  title={`WhatsApp ile Yaz: ${s.tel}`}
                                  className="text-emerald-500 hover:text-emerald-400"
                                >
                                  <MessageSquare className="w-2.5 h-2.5 inline" />
                                </a>
                              );
                            })()}
                          </div>
                        )}
                      </div>
                    </td>

                    {/* Alış (Maliyet) */}
                    <td className="py-3 px-3 text-right font-medium text-slate-600 dark:text-slate-300 whitespace-nowrap tabular-nums font-mono">
                      {formatCurrency(s.alis)}
                    </td>

                    {/* Satış (Ciro) */}
                    <td className="py-3 px-3 text-right font-bold text-slate-900 dark:text-white whitespace-nowrap tabular-nums font-mono">
                      {formatCurrency(s.satis)}
                    </td>

                    {/* Net Kâr & Marj */}
                    <td className="py-3 px-3 text-right whitespace-nowrap">
                      <div
                        className={`font-bold tabular-nums font-mono ${
                          s.kar >= 0
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-rose-600 dark:text-rose-400'
                        }`}
                      >
                        {formatCurrency(s.kar)}
                      </div>
                      <div className="flex items-center justify-end space-x-1.5 mt-0.5">
                        <span className="text-[10px] text-slate-500 dark:text-slate-400 tabular-nums">
                          %{(s.oran * 100).toFixed(1)} marj
                        </span>
                        {s.kar < 0 && (
                          <span className="inline-flex items-center px-1.5 py-0.5 text-[9px] font-bold rounded-md bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/25">
                            Zarar
                          </span>
                        )}
                        {s.kar >= 0 && s.satis > 0 && s.oran < 0.03 && (
                          <span className="inline-flex items-center px-1.5 py-0.5 text-[9px] font-semibold rounded-md bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/25">
                            Düşük
                          </span>
                        )}
                      </div>
                    </td>

                    {/* Durum / Statü (Tıklanabilir Hızlı Değiştirici) */}
                    <td className="py-3 px-3 text-center whitespace-nowrap relative">
                      <button
                        type="button"
                        disabled={!canModify}
                        onClick={() => {
                          if (!canModify) return;
                          setActiveStatusMenuId(activeStatusMenuId === s.id ? null : s.id);
                        }}
                        className={`inline-flex items-center px-2.5 py-1 rounded-xl text-[11px] font-semibold border ${
                          canModify ? 'cursor-pointer hover:opacity-85' : 'cursor-default opacity-90'
                        } ${badge.bg} ${badge.text} ${badge.border} transition-opacity shadow-xs`}
                        title={canModify ? 'Durumu değiştirmek için tıklayın' : 'Yalnızca sorumlu personel veya yönetici değiştirebilir'}
                      >
                        <span className={`w-1.5 h-1.5 rounded-full mr-1.5 ${badge.dot}`} />
                        {badge.label}
                      </button>

                      {/* Hızlı Durum Menüsü */}
                      {canModify && activeStatusMenuId === s.id && (
                        <div className="absolute right-2 top-10 z-20 w-44 bg-white dark:bg-[#112233] border border-slate-200 dark:border-white/10 rounded-2xl shadow-xl p-1.5 text-left animate-fadeIn">
                          <p className="text-[10px] font-semibold text-slate-400 px-2.5 py-1 uppercase tracking-wider">
                            Durum Güncelle
                          </p>
                          {statuses.map((st) => (
                            <button
                              key={st}
                              onClick={() => {
                                onStatusChange(s.id, st);
                                setActiveStatusMenuId(null);
                              }}
                              className={`w-full text-left px-2.5 py-1.5 text-xs rounded-xl font-medium transition-colors cursor-pointer ${
                                s.arac_durumu === st
                                  ? 'bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 font-bold'
                                  : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#183650]'
                              }`}
                            >
                              {st}
                            </button>
                          ))}
                        </div>
                      )}
                    </td>

                    {/* İşlemler Butonları */}
                    <td className="py-3 px-3 text-center whitespace-nowrap">
                      <div className="flex items-center justify-center space-x-1">
                        {/* Detay Görüntüle */}
                        <button
                          onClick={() => onViewDetail(s)}
                          title="Detaylı İncele"
                          className="p-1.5 rounded-xl text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-indigo-500/10 transition-colors cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>

                        {/* Düzenle */}
                        {canModify && (
                          <button
                            onClick={() => onEdit(s)}
                            title="Sevkiyatı Düzenle"
                            className="p-1.5 rounded-xl text-slate-400 hover:text-amber-600 dark:hover:text-amber-400 hover:bg-amber-500/10 transition-colors cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                        )}

                        {/* Evraklar (Ehliyet & Ruhsat) */}
                        <button
                          onClick={() => onManageDocuments && onManageDocuments(s)}
                          title={
                            docCount > 0
                              ? `Şoför Evrakları (${docCount} Adet Kayıtlı Evrak)`
                              : 'Şoför Evrakları (Ehliyet, Ruhsat Ekle)'
                          }
                          className={`p-1.5 rounded-xl transition-all cursor-pointer relative ${
                            docCount > 0
                              ? 'text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 hover:bg-emerald-500/20'
                              : 'text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-indigo-500/10'
                          }`}
                        >
                          {docCount > 0 ? (
                            <FileCheck className="w-3.5 h-3.5" />
                          ) : (
                            <FileText className="w-3.5 h-3.5" />
                          )}
                          {docCount > 0 && (
                            <span className="absolute -top-1 -right-1 w-3.5 h-3.5 bg-emerald-500 text-white text-[9px] font-bold rounded-full flex items-center justify-center ring-1 ring-white dark:ring-[#112233]">
                              {docCount}
                            </span>
                          )}
                        </button>

                        {/* Sil */}
                        {canModify && (
                          <button
                            onClick={() => onDelete(s)}
                            title="Sevkiyatı Sil"
                            className="p-1.5 rounded-xl text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Sayfalama (Pagination) */}
      <div className="p-4 border-t border-slate-200/80 dark:border-slate-800/80 flex flex-wrap items-center justify-between gap-3 bg-slate-50/50 dark:bg-[#0b1622]/50">
        <div className="text-xs text-slate-500 dark:text-slate-400">
          Sayfa <span className="font-bold text-slate-800 dark:text-slate-200 tabular-nums">{currentPage}</span> / {totalPages} (Toplam <span className="tabular-nums font-semibold">{totalCount}</span> kayıt)
        </div>

        <div className="flex items-center space-x-1.5">
          <button
            onClick={() => onPageChange(currentPage - 1)}
            disabled={currentPage <= 1}
            className="p-2 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#183650] text-slate-600 dark:text-slate-300 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-100 dark:hover:bg-[#1f2c4a] transition-colors cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <span className="text-xs font-bold px-3 py-1.5 rounded-xl bg-indigo-600 text-white shadow-xs tabular-nums">
            {currentPage}
          </span>

          <button
            onClick={() => onPageChange(currentPage + 1)}
            disabled={currentPage >= totalPages}
            className="p-2 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#183650] text-slate-600 dark:text-slate-300 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-100 dark:hover:bg-[#1f2c4a] transition-colors cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
