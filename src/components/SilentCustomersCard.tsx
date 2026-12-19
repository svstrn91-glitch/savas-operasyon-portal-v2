'use client';

import React, { useState } from 'react';
import { SilentCustomersSummary } from '@/lib/types';
import { formatCurrency, formatDate, formatNumber } from '@/lib/utils';
import { AlertTriangle, CheckCircle2, ArrowRight, ChevronDown, ChevronUp } from 'lucide-react';

interface SilentCustomersCardProps {
  summary: SilentCustomersSummary | null;
  onInspectCompany: (companyName: string) => void;
}

export default function SilentCustomersCard({
  summary,
  onInspectCompany,
}: SilentCustomersCardProps) {
  const [expanded, setExpanded] = useState(false);

  if (!summary) return null;

  const hasItems = summary.items.length > 0;
  const visibleItems = expanded ? summary.items : summary.items.slice(0, 6);
  const canToggle = summary.items.length > 6;

  return (
    <section className="bg-white dark:bg-[#112233] border border-amber-200/80 dark:border-amber-500/25 rounded-2xl p-4 sm:p-5 shadow-xs space-y-4 transition-colors">
      {/* Başlık ve Özet Rozetler */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div className="flex items-start sm:items-center space-x-3">
          <div className="p-2.5 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/25 shrink-0">
            {hasItems ? (
              <AlertTriangle className="w-5 h-5" />
            ) : (
              <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
            )}
          </div>
          <div>
            <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
              Bu Ay Sessiz Kalan Önemli Firmalar
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 font-medium">
              {summary.previousMonth} ayında aktif olup {summary.currentMonth} ayında henüz sevkiyatı olmayan firmalar
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold tabular-nums border ${
              hasItems
                ? 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/25'
                : 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/25'
            }`}
          >
            {formatNumber(summary.totalSilentCount)} Sessiz Firma
          </span>
          {hasItems && (
            <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold tabular-nums bg-rose-500/10 text-rose-700 dark:text-rose-300 border border-rose-500/25">
              Geçen Ay Ciro: {formatCurrency(summary.totalPreviousSatis)}
            </span>
          )}
        </div>
      </div>

      {/* İçerik */}
      {!hasItems ? (
        <div className="rounded-xl bg-emerald-50/70 dark:bg-emerald-950/20 border border-emerald-200/70 dark:border-emerald-800/40 px-4 py-5 flex items-center gap-3">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
          <p className="text-xs sm:text-sm font-medium text-emerald-800 dark:text-emerald-300">
            Harika! {summary.previousMonth} ayında aktif çalışan tüm müşteriler {summary.currentMonth} ayında da hareketli.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="overflow-x-auto -mx-4 sm:mx-0">
            <table className="w-full min-w-[700px] text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200/80 dark:border-white/10 text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  <th className="py-2.5 pl-4 sm:pl-2 pr-3">Müşteri Firma</th>
                  <th className="py-2.5 px-3 text-right">Geçen Ay Sevkiyat</th>
                  <th className="py-2.5 px-3 text-right">Geçen Ay Ciro</th>
                  <th className="py-2.5 px-3 text-right">Geçen Ay Net Kâr</th>
                  <th className="py-2.5 px-3">Sorumlu</th>
                  <th className="py-2.5 px-3">Son İş Tarihi</th>
                  <th className="py-2.5 pl-3 pr-4 sm:pr-2 text-right">İşlem</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-white/5 text-xs">
                {visibleItems.map((item) => (
                  <tr
                    key={item.name}
                    className="hover:bg-amber-50/40 dark:hover:bg-white/[0.03] transition-colors"
                  >
                    <td className="py-2.5 pl-4 sm:pl-2 pr-3 font-bold text-slate-900 dark:text-slate-100 max-w-[240px] truncate" title={item.name}>
                      {item.name}
                    </td>
                    <td className="py-2.5 px-3 text-right font-semibold text-slate-700 dark:text-slate-300 tabular-nums">
                      {formatNumber(item.prevCount)}
                    </td>
                    <td className="py-2.5 px-3 text-right font-bold text-indigo-600 dark:text-indigo-400 tabular-nums">
                      {formatCurrency(item.prevSatis)}
                    </td>
                    <td
                      className={`py-2.5 px-3 text-right font-bold tabular-nums ${
                        item.prevKar >= 0
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-rose-600 dark:text-rose-400'
                      }`}
                    >
                      {formatCurrency(item.prevKar)}
                    </td>
                    <td className="py-2.5 px-3">
                      <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                        {item.lastPersonel || '-'}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-slate-600 dark:text-slate-400 tabular-nums whitespace-nowrap">
                      {formatDate(item.lastDate)}
                    </td>
                    <td className="py-2.5 pl-3 pr-4 sm:pr-2 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onInspectCompany(item.name)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-700 dark:text-indigo-300 border border-indigo-500/20 transition-colors cursor-pointer"
                      >
                        <span>Geçmişi Gör</span>
                        <ArrowRight className="w-3 h-3" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {canToggle && (
            <div className="flex justify-center pt-1">
              <button
                type="button"
                onClick={() => setExpanded((prev) => !prev)}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800/80 hover:bg-slate-200/80 dark:hover:bg-slate-700/80 transition-colors cursor-pointer"
              >
                {expanded ? (
                  <>
                    <ChevronUp className="w-3.5 h-3.5" />
                    <span>Daha Az Göster</span>
                  </>
                ) : (
                  <>
                    <ChevronDown className="w-3.5 h-3.5" />
                    <span>Tümünü Göster ({summary.items.length})</span>
                  </>
                )}
              </button>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
