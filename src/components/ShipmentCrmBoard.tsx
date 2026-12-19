'use client';

import React, { DragEvent, useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Building2,
  CalendarClock,
  Check,
  CheckCircle2,
  Clock3,
  MessageSquareText,
  Plus,
  RefreshCw,
  Truck,
  X,
} from 'lucide-react';
import { Shipment, ShipmentCrmRecord, ShipmentCrmStage, User } from '@/lib/types';
import { getInitialCrmStage, SHIPMENT_CRM_STAGES } from '@/lib/shipment-crm';
import { formatCurrency, formatDate, normalizePersonnel } from '@/lib/utils';

interface ShipmentCrmBoardProps {
  shipments: Shipment[];
  currentUser: User | null;
}

interface CompanyHistoryResponse {
  shipments?: Shipment[];
  error?: string;
}

const columnClasses: Record<string, string> = {
  slate: 'border-slate-300 dark:border-slate-700 bg-slate-100/70 dark:bg-slate-900/60',
  sky: 'border-sky-300 dark:border-sky-800 bg-sky-50/80 dark:bg-sky-950/20',
  violet: 'border-violet-300 dark:border-violet-800 bg-violet-50/80 dark:bg-violet-950/20',
  amber: 'border-amber-300 dark:border-amber-800 bg-amber-50/80 dark:bg-amber-950/20',
  blue: 'border-blue-300 dark:border-blue-800 bg-blue-50/80 dark:bg-blue-950/20',
  emerald: 'border-emerald-300 dark:border-emerald-800 bg-emerald-50/80 dark:bg-emerald-950/20',
  orange: 'border-orange-300 dark:border-orange-800 bg-orange-50/80 dark:bg-orange-950/20',
  indigo: 'border-indigo-300 dark:border-indigo-800 bg-indigo-50/80 dark:bg-indigo-950/20',
  green: 'border-green-300 dark:border-green-800 bg-green-50/80 dark:bg-green-950/20',
};

function isTaskOverdue(dueAt: string | null, completed: boolean) {
  return Boolean(dueAt && !completed && new Date(dueAt).getTime() < new Date().setHours(0, 0, 0, 0));
}

export default function ShipmentCrmBoard({ shipments, currentUser }: ShipmentCrmBoardProps) {
  const [records, setRecords] = useState<Map<string, ShipmentCrmRecord>>(new Map());
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [mutationError, setMutationError] = useState<string | null>(null);
  const [isMutating, setIsMutating] = useState(false);
  const [selectedShipmentId, setSelectedShipmentId] = useState<string | null>(null);
  const [companyHistoryState, setCompanyHistoryState] = useState<{
    company: string;
    shipments: Shipment[];
  } | null>(null);
  const [companyLoading, setCompanyLoading] = useState(false);
  const [companyError, setCompanyError] = useState<string | null>(null);
  const [noteDraft, setNoteDraft] = useState('');
  const [taskTitle, setTaskTitle] = useState('');
  const [taskDueAt, setTaskDueAt] = useState('');
  const [visibleCounts, setVisibleCounts] = useState<Record<string, number>>({});
  const [draggedShipmentId, setDraggedShipmentId] = useState<string | null>(null);

  const fetchRecords = useCallback(async (showLoader = true) => {
    try {
      if (showLoader) setIsLoading(true);
      setLoadError(null);
      const response = await fetch('/api/shipment-crm', { cache: 'no-store' });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'CRM kayıtları yüklenemedi.');
      setRecords(
        new Map(
          (data.records as ShipmentCrmRecord[]).map((record) => [record.shipment_id, record])
        )
      );
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : 'CRM kayıtları yüklenemedi.');
    } finally {
      if (showLoader) setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch('/api/shipment-crm', { cache: 'no-store' })
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || 'CRM kayıtları yüklenemedi.');
        return data.records as ShipmentCrmRecord[];
      })
      .then((loadedRecords) => {
        if (active) {
          setRecords(
            new Map(loadedRecords.map((record) => [record.shipment_id, record]))
          );
        }
      })
      .catch((error: unknown) => {
        if (active) {
          setLoadError(error instanceof Error ? error.message : 'CRM kayıtları yüklenemedi.');
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const selectedShipment = useMemo(
    () => shipments.find((shipment) => shipment.id === selectedShipmentId) || null,
    [shipments, selectedShipmentId]
  );
  const selectedRecord = selectedShipment
    ? records.get(selectedShipment.id) || {
        shipment_id: selectedShipment.id,
        stage: getInitialCrmStage(selectedShipment.arac_durumu),
        notes: [],
        tasks: [],
        activity: [],
        updated_at: '',
      }
    : null;

  const companyHistory = useMemo(() => {
    if (
      !selectedShipment ||
      companyHistoryState?.company.trim().toLocaleLowerCase('tr') !==
        selectedShipment.firma_ismi.trim().toLocaleLowerCase('tr')
    ) {
      return [];
    }
    return companyHistoryState.shipments;
  }, [selectedShipment, companyHistoryState]);

  const fetchCompanyHistory = useCallback(async (companyName: string) => {
    try {
      setCompanyLoading(true);
      setCompanyError(null);
      const params = new URLSearchParams({
        ay: 'all',
        firma: companyName,
        limit: '500',
      });
      const response = await fetch(`/api/shipments?${params}`, { cache: 'no-store' });
      const data = (await response.json()) as CompanyHistoryResponse;
      if (!response.ok) throw new Error(data.error || 'Firma geçmişi yüklenemedi.');
      const exactCompanyShipments = (data.shipments || []).filter(
        (shipment) =>
          shipment.firma_ismi.trim().toLocaleLowerCase('tr') ===
          companyName.trim().toLocaleLowerCase('tr')
      );
      setCompanyHistoryState({ company: companyName, shipments: exactCompanyShipments });
    } catch (error) {
      setCompanyError(error instanceof Error ? error.message : 'Firma geçmişi yüklenemedi.');
    } finally {
      setCompanyLoading(false);
    }
  }, []);

  const openShipmentDetails = (shipment: Shipment) => {
    setSelectedShipmentId(shipment.id);
    setMutationError(null);
    void fetchCompanyHistory(shipment.firma_ismi);
  };

  const shipmentsByStage = useMemo(() => {
    const groups = new Map<ShipmentCrmStage, Shipment[]>(
      SHIPMENT_CRM_STAGES.map((stage) => [stage.id, []])
    );
    for (const shipment of shipments) {
      const stage =
        records.get(shipment.id)?.stage || getInitialCrmStage(shipment.arac_durumu);
      groups.get(stage)?.push(shipment);
    }
    return groups;
  }, [shipments, records]);

  const reminderSummary = useMemo(() => {
    const tasks = shipments.flatMap((shipment) => records.get(shipment.id)?.tasks || []);
    const overdue = tasks.filter((task) => isTaskOverdue(task.dueAt, task.completed)).length;
    const today = tasks.filter((task) => {
      if (!task.dueAt || task.completed || isTaskOverdue(task.dueAt, task.completed)) return false;
      return new Date(task.dueAt).toDateString() === new Date().toDateString();
    }).length;
    return { overdue, today };
  }, [shipments, records]);

  const saveAction = async (payload: Record<string, string>) => {
    if (!selectedShipment) return;
    setIsMutating(true);
    setMutationError(null);
    try {
      const response = await fetch('/api/shipment-crm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ shipmentId: selectedShipment.id, ...payload }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'CRM değişikliği kaydedilemedi.');
      setRecords((previous) => {
        const next = new Map(previous);
        next.set(data.record.shipment_id, data.record as ShipmentCrmRecord);
        return next;
      });
      return true;
    } catch (error) {
      setMutationError(error instanceof Error ? error.message : 'CRM değişikliği kaydedilemedi.');
      return false;
    } finally {
      setIsMutating(false);
    }
  };

  const updateStage = async (shipmentId: string, stage: ShipmentCrmStage) => {
    const shipment = shipments.find((item) => item.id === shipmentId);
    if (!shipment || !canModify(shipment)) return;
    setIsMutating(true);
    setMutationError(null);
    try {
      const response = await fetch('/api/shipment-crm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ shipmentId, action: 'set_stage', stage }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Aşama güncellenemedi.');
      setRecords((previous) => {
        const next = new Map(previous);
        next.set(data.record.shipment_id, data.record as ShipmentCrmRecord);
        return next;
      });
    } catch (error) {
      setMutationError(error instanceof Error ? error.message : 'Aşama güncellenemedi.');
    } finally {
      setIsMutating(false);
      setDraggedShipmentId(null);
    }
  };

  function canModify(shipment: Shipment) {
    return (
      currentUser?.role === 'admin' ||
      normalizePersonnel(currentUser?.username) === normalizePersonnel(shipment.personel)
    );
  }

  const handleDrop = (event: DragEvent<HTMLDivElement>, stage: ShipmentCrmStage) => {
    event.preventDefault();
    if (draggedShipmentId) void updateStage(draggedShipmentId, stage);
  };

  const companyStats = useMemo(() => {
    const total = companyHistory.reduce(
      (summary, shipment) => ({
        count: summary.count + 1,
        sales: summary.sales + Number(shipment.satis || 0),
        profit: summary.profit + Number(shipment.kar || 0),
      }),
      { count: 0, sales: 0, profit: 0 }
    );
    return {
      ...total,
      latest: [...companyHistory].sort((a, b) => b.tarih.localeCompare(a.tarih)).slice(0, 8),
    };
  }, [companyHistory]);

  const closeDetails = () => {
    setSelectedShipmentId(null);
    setNoteDraft('');
    setTaskTitle('');
    setTaskDueAt('');
    setMutationError(null);
  };

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs dark:border-white/10 dark:bg-[#112233]">
        <div>
          <h2 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
            <Truck className="h-4 w-4 text-indigo-500" />
            CRM Sevkiyat Panosu
          </h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Aşamaları kartları sürükleyerek veya kart içindeki seçimle güncelleyin.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300">
            {shipments.length} sevkiyat
          </span>
          {reminderSummary.today > 0 && (
            <span className="inline-flex items-center gap-1 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-xs font-semibold text-amber-700 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-300">
              <CalendarClock className="h-3.5 w-3.5" />
              Bugün {reminderSummary.today}
            </span>
          )}
          {reminderSummary.overdue > 0 && (
            <span className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300">
              <AlertCircle className="h-3.5 w-3.5" />
              Geciken {reminderSummary.overdue}
            </span>
          )}
          <button
            type="button"
            onClick={() => void fetchRecords()}
            disabled={isLoading}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin' : ''}`} />
            Yenile
          </button>
        </div>
      </div>

      {loadError && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800 dark:border-rose-900 dark:bg-rose-950/30 dark:text-rose-200">
          <span>{loadError}</span>
          <span className="text-xs">CRM migration çalıştırılmamış olabilir.</span>
        </div>
      )}
      {mutationError && !selectedShipment && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800 dark:border-rose-900 dark:bg-rose-950/30 dark:text-rose-200">
          {mutationError}
        </div>
      )}

      {isLoading ? (
        <div className="flex min-h-48 items-center justify-center rounded-2xl border border-slate-200 bg-white text-sm text-slate-500 dark:border-slate-800 dark:bg-[#112233] dark:text-slate-400">
          CRM kayıtları yükleniyor...
        </div>
      ) : (
        <div className="flex gap-3 overflow-x-auto pb-3">
          {SHIPMENT_CRM_STAGES.map((stage) => {
            const stageShipments = shipmentsByStage.get(stage.id) || [];
            const visibleCount = visibleCounts[stage.id] || 30;
            return (
              <div
                key={stage.id}
                onDragOver={(event) => event.preventDefault()}
                onDrop={(event) => handleDrop(event, stage.id)}
                className={`flex w-[290px] shrink-0 flex-col rounded-2xl border p-2.5 ${columnClasses[stage.color]}`}
              >
                <div className="mb-2 flex items-center justify-between gap-2 px-1 py-1">
                  <h3 className="text-xs font-bold text-slate-800 dark:text-slate-100">
                    {stage.label}
                  </h3>
                  <span className="rounded-md bg-white/80 px-2 py-0.5 text-[11px] font-bold tabular-nums text-slate-600 dark:bg-slate-900/80 dark:text-slate-300">
                    {stageShipments.length}
                  </span>
                </div>
                <div className="max-h-[70vh] min-h-20 space-y-2 overflow-y-auto pr-0.5">
                  {stageShipments.length === 0 ? (
                    <p className="rounded-xl border border-dashed border-slate-300/80 px-3 py-5 text-center text-xs text-slate-400 dark:border-slate-700">
                      Bu aşamada sevkiyat yok
                    </p>
                  ) : (
                    stageShipments.slice(0, visibleCount).map((shipment) => {
                      const record = records.get(shipment.id);
                      const canEdit = canModify(shipment);
                      const openTasks = record?.tasks.filter((task) => !task.completed).length || 0;
                      return (
                        <article
                          key={shipment.id}
                          draggable={canEdit}
                          onDragStart={() => setDraggedShipmentId(shipment.id)}
                          onDragEnd={() => setDraggedShipmentId(null)}
                          className={`rounded-xl border border-slate-200/90 bg-white p-3 shadow-xs transition hover:-translate-y-0.5 hover:shadow-md dark:border-slate-700/80 dark:bg-[#112233] ${
                            draggedShipmentId === shipment.id ? 'opacity-50' : ''
                          } ${canEdit ? 'cursor-grab active:cursor-grabbing' : ''}`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <button
                              type="button"
                              onClick={() => openShipmentDetails(shipment)}
                              className="min-w-0 text-left"
                            >
                              <span className="font-mono text-[11px] font-bold text-indigo-600 dark:text-indigo-400">
                                {shipment.id}
                              </span>
                              <span className="mt-1 block line-clamp-2 text-xs font-bold text-slate-900 dark:text-white">
                                {shipment.firma_ismi}
                              </span>
                            </button>
                            <button
                              type="button"
                              onClick={() => openShipmentDetails(shipment)}
                              title="Firma ve sevkiyat CRM detayları"
                              className="rounded-lg p-1.5 text-slate-400 hover:bg-indigo-50 hover:text-indigo-600 dark:hover:bg-indigo-950/50 dark:hover:text-indigo-300"
                            >
                              <Building2 className="h-4 w-4" />
                            </button>
                          </div>
                          <div className="mt-2 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                            <span>{formatDate(shipment.tarih)}</span>
                            <span className="font-semibold text-slate-700 dark:text-slate-300">
                              {shipment.alinan_il} → {shipment.teslim_il}
                            </span>
                          </div>
                          <div className="mt-2 flex items-center justify-between gap-2">
                            <span className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                              {shipment.plaka || 'Plaka yok'} · {shipment.surucu || 'Sürücü yok'}
                            </span>
                            <span className="shrink-0 text-[11px] font-bold text-emerald-700 dark:text-emerald-400">
                              {formatCurrency(shipment.kar)}
                            </span>
                          </div>
                          <div className="mt-2 flex items-center gap-2 border-t border-slate-100 pt-2 dark:border-slate-800">
                            <span className="inline-flex items-center gap-1 text-[10px] text-slate-500 dark:text-slate-400">
                              <MessageSquareText className="h-3 w-3" />
                              {record?.notes.length || 0}
                            </span>
                            <span className="inline-flex items-center gap-1 text-[10px] text-slate-500 dark:text-slate-400">
                              <CheckCircle2 className="h-3 w-3" />
                              {openTasks}
                            </span>
                            <select
                              aria-label={`${shipment.id} CRM aşamasını değiştir`}
                              value={stage.id}
                              disabled={!canEdit || isMutating}
                              onClick={(event) => event.stopPropagation()}
                              onChange={(event) =>
                                void updateStage(shipment.id, event.target.value as ShipmentCrmStage)
                              }
                              className="ml-auto max-w-[145px] rounded-md border border-slate-200 bg-slate-50 px-1.5 py-1 text-[10px] font-semibold text-slate-700 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                            >
                              {SHIPMENT_CRM_STAGES.map((item) => (
                                <option key={item.id} value={item.id}>
                                  {item.label}
                                </option>
                              ))}
                            </select>
                          </div>
                        </article>
                      );
                    })
                  )}
                  {stageShipments.length > visibleCount && (
                    <button
                      type="button"
                      onClick={() =>
                        setVisibleCounts((previous) => ({
                          ...previous,
                          [stage.id]: visibleCount + 30,
                        }))
                      }
                      className="w-full rounded-lg border border-slate-200 bg-white/70 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-white dark:border-slate-700 dark:bg-slate-900/60 dark:text-slate-300 dark:hover:bg-slate-900"
                    >
                      30 kayıt daha göster ({stageShipments.length - visibleCount} kaldı)
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {selectedShipment && selectedRecord && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 p-3 backdrop-blur-sm sm:p-6">
          <div className="mx-auto my-2 w-full max-w-5xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-[#112233]">
            <div className="flex items-start justify-between gap-4 border-b border-slate-200 p-4 dark:border-slate-800 sm:p-5">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-bold text-indigo-600 dark:text-indigo-400">
                    {selectedShipment.id}
                  </span>
                  <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                    {SHIPMENT_CRM_STAGES.find((stage) => stage.id === selectedRecord.stage)?.label}
                  </span>
                </div>
                <h2 className="mt-1 truncate text-lg font-bold text-slate-900 dark:text-white">
                  {selectedShipment.firma_ismi}
                </h2>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  {formatDate(selectedShipment.tarih)} · {selectedShipment.alinan_il} →{' '}
                  {selectedShipment.teslim_il}
                </p>
              </div>
              <button
                type="button"
                onClick={closeDetails}
                aria-label="CRM detayını kapat"
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid gap-0 lg:grid-cols-[1.05fr_0.95fr]">
              <div className="space-y-5 border-b border-slate-200 p-4 dark:border-slate-800 lg:border-b-0 lg:border-r sm:p-5">
                <section>
                  <div className="mb-2 flex items-center justify-between">
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">Firma özeti</h3>
                    {companyLoading && <Clock3 className="h-4 w-4 animate-pulse text-slate-400" />}
                  </div>
                  {companyError && (
                    <p className="mb-2 rounded-lg bg-rose-50 p-2 text-xs text-rose-700 dark:bg-rose-950/40 dark:text-rose-300">
                      Firma geçmişi yüklenemedi: {companyError}
                    </p>
                  )}
                  <div className="grid grid-cols-3 gap-2">
                    <Metric label="Sevkiyat" value={companyLoading ? '…' : String(companyStats.count)} />
                    <Metric label="Toplam ciro" value={formatCurrency(companyStats.sales)} />
                    <Metric label="Toplam kâr" value={formatCurrency(companyStats.profit)} />
                  </div>
                  {companyHistory.length > 0 && (
                    <div className="mt-3 overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800">
                      {companyStats.latest.map((shipment) => (
                        <div
                          key={shipment.id}
                          className="flex items-center justify-between gap-3 border-b border-slate-100 px-3 py-2 last:border-b-0 dark:border-slate-800"
                        >
                          <div className="min-w-0">
                            <span className="font-mono text-[10px] font-bold text-indigo-600 dark:text-indigo-400">
                              {shipment.id}
                            </span>
                            <span className="ml-2 text-[10px] text-slate-500 dark:text-slate-400">
                              {formatDate(shipment.tarih)}
                            </span>
                          </div>
                          <span className="shrink-0 text-[10px] font-semibold text-slate-600 dark:text-slate-300">
                            {shipment.arac_durumu}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </section>

                <section>
                  <h3 className="mb-2 text-sm font-bold text-slate-900 dark:text-white">Aşama</h3>
                  <select
                    value={selectedRecord.stage}
                    disabled={!canModify(selectedShipment) || isMutating}
                    onChange={(event) =>
                      void saveAction({
                        action: 'set_stage',
                        stage: event.target.value,
                      })
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-semibold text-slate-800 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  >
                    {SHIPMENT_CRM_STAGES.map((stage) => (
                      <option key={stage.id} value={stage.id}>
                        {stage.label}
                      </option>
                    ))}
                  </select>
                </section>

                <section>
                  <h3 className="mb-2 text-sm font-bold text-slate-900 dark:text-white">Not ekle</h3>
                  <form
                    onSubmit={async (event) => {
                      event.preventDefault();
                      if (!noteDraft.trim()) return;
                      const saved = await saveAction({ action: 'add_note', text: noteDraft });
                      if (saved) setNoteDraft('');
                    }}
                    className="space-y-2"
                  >
                    <textarea
                      value={noteDraft}
                      onChange={(event) => setNoteDraft(event.target.value)}
                      maxLength={1200}
                      rows={3}
                      disabled={!canModify(selectedShipment) || isMutating}
                      placeholder="Müşteri görüşmesi veya sevkiyat notu..."
                      className="w-full resize-y rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 placeholder:text-slate-400 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                    />
                    <button
                      type="submit"
                      disabled={!canModify(selectedShipment) || isMutating || !noteDraft.trim()}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-2 text-xs font-semibold text-white hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Notu kaydet
                    </button>
                  </form>
                  <div className="mt-3 max-h-40 space-y-2 overflow-y-auto">
                    {selectedRecord.notes.length === 0 ? (
                      <p className="text-xs text-slate-400">Henüz not eklenmedi.</p>
                    ) : (
                      [...selectedRecord.notes].reverse().map((note) => (
                        <div
                          key={note.id}
                          className="rounded-lg border border-slate-200 bg-slate-50 p-2.5 dark:border-slate-800 dark:bg-slate-900/70"
                        >
                          <p className="whitespace-pre-wrap text-xs text-slate-700 dark:text-slate-200">
                            {note.text}
                          </p>
                          <p className="mt-1 text-[10px] text-slate-400">
                            {note.author} · {new Date(note.createdAt).toLocaleString('tr-TR')}
                          </p>
                        </div>
                      ))
                    )}
                  </div>
                </section>
              </div>

              <div className="space-y-5 p-4 sm:p-5">
                <section>
                  <h3 className="mb-2 text-sm font-bold text-slate-900 dark:text-white">
                    Görev ve hatırlatma
                  </h3>
                  <form
                    onSubmit={async (event) => {
                      event.preventDefault();
                      if (!taskTitle.trim()) return;
                      const saved = await saveAction({
                        action: 'add_task',
                        title: taskTitle,
                        dueAt: taskDueAt,
                      });
                      if (saved) {
                        setTaskTitle('');
                        setTaskDueAt('');
                      }
                    }}
                    className="space-y-2"
                  >
                    <input
                      value={taskTitle}
                      onChange={(event) => setTaskTitle(event.target.value)}
                      maxLength={200}
                      disabled={!canModify(selectedShipment) || isMutating}
                      placeholder="Örn. Teslimat için müşteriyi ara"
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 placeholder:text-slate-400 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                    />
                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        type="date"
                        value={taskDueAt}
                        onChange={(event) => setTaskDueAt(event.target.value)}
                        disabled={!canModify(selectedShipment) || isMutating}
                        className="rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs text-slate-700 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                      />
                      <button
                        type="submit"
                        disabled={!canModify(selectedShipment) || isMutating || !taskTitle.trim()}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-2 text-xs font-semibold text-white hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        Görev ekle
                      </button>
                    </div>
                  </form>
                  <div className="mt-3 max-h-48 space-y-2 overflow-y-auto">
                    {selectedRecord.tasks.length === 0 ? (
                      <p className="text-xs text-slate-400">Henüz görev yok.</p>
                    ) : (
                      [...selectedRecord.tasks]
                        .sort((a, b) => Number(a.completed) - Number(b.completed))
                        .map((task) => {
                          const overdue = isTaskOverdue(task.dueAt, task.completed);
                          return (
                            <div
                              key={task.id}
                              className={`flex items-start gap-2 rounded-lg border p-2.5 ${
                                overdue
                                  ? 'border-rose-200 bg-rose-50 dark:border-rose-900 dark:bg-rose-950/30'
                                  : 'border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-900/70'
                              }`}
                            >
                              <button
                                type="button"
                                disabled={!canModify(selectedShipment) || isMutating}
                                onClick={() =>
                                  void saveAction({ action: 'toggle_task', taskId: task.id })
                                }
                                aria-label={task.completed ? 'Görevi yeniden aç' : 'Görevi tamamla'}
                                className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                                  task.completed
                                    ? 'border-emerald-500 bg-emerald-500 text-white'
                                    : 'border-slate-300 dark:border-slate-600'
                                }`}
                              >
                                {task.completed && <Check className="h-3 w-3" />}
                              </button>
                              <div className="min-w-0 flex-1">
                                <p
                                  className={`text-xs font-medium ${
                                    task.completed
                                      ? 'text-slate-400 line-through'
                                      : 'text-slate-800 dark:text-slate-200'
                                  }`}
                                >
                                  {task.title}
                                </p>
                                <p className={`mt-1 text-[10px] ${overdue ? 'text-rose-600 dark:text-rose-300' : 'text-slate-400'}`}>
                                  {task.dueAt
                                    ? `${overdue ? 'Gecikti · ' : 'Hatırlatma · '}${new Date(task.dueAt).toLocaleDateString('tr-TR')}`
                                    : 'Tarih atanmadı'}
                                  {' · '}
                                  {task.createdBy}
                                </p>
                              </div>
                            </div>
                          );
                        })
                    )}
                  </div>
                </section>

                <section>
                  <h3 className="mb-2 text-sm font-bold text-slate-900 dark:text-white">
                    Aktivite geçmişi
                  </h3>
                  <div className="max-h-52 space-y-2 overflow-y-auto border-l border-slate-200 pl-3 dark:border-slate-700">
                    {selectedRecord.activity.length === 0 ? (
                      <p className="text-xs text-slate-400">Henüz aktivite kaydı yok.</p>
                    ) : (
                      [...selectedRecord.activity].reverse().map((activity) => (
                        <div key={activity.id} className="relative">
                          <span className="absolute -left-[17px] top-1 h-2 w-2 rounded-full bg-indigo-400" />
                          <p className="text-xs text-slate-700 dark:text-slate-300">
                            {activity.description}
                          </p>
                          <p className="mt-0.5 text-[10px] text-slate-400">
                            {activity.actor} · {new Date(activity.createdAt).toLocaleString('tr-TR')}
                          </p>
                        </div>
                      ))
                    )}
                  </div>
                </section>

                {mutationError && (
                  <p className="rounded-lg border border-rose-200 bg-rose-50 p-2.5 text-xs text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300">
                    {mutationError}
                  </p>
                )}
                {!canModify(selectedShipment) && (
                  <p className="rounded-lg bg-amber-50 p-2.5 text-xs text-amber-700 dark:bg-amber-950/40 dark:text-amber-300">
                    Bu sevkiyatı yalnızca sorumlu personel veya yönetici düzenleyebilir.
                  </p>
                )}
              </div>
            </div>

            <div className="flex justify-end border-t border-slate-200 p-3 dark:border-slate-800">
              <button
                type="button"
                onClick={closeDetails}
                className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                Kapat
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0 rounded-xl border border-slate-200 bg-slate-50 p-2.5 dark:border-slate-800 dark:bg-slate-900/70">
      <p className="truncate text-[10px] font-medium text-slate-500 dark:text-slate-400">{label}</p>
      <p className="mt-1 truncate text-xs font-bold text-slate-900 dark:text-white">{value}</p>
    </div>
  );
}
