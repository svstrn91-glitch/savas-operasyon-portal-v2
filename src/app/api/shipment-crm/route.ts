import { randomUUID } from 'node:crypto';
import { NextResponse } from 'next/server';
import { getSupabaseAdmin, requiresSupabaseAdmin } from '@/lib/supabase-admin';
import { getSessionUser } from '@/lib/session';
import { normalizePersonnel } from '@/lib/utils';
import {
  Shipment,
  ShipmentCrmActivity,
  ShipmentCrmRecord,
  ShipmentCrmStage,
  ShipmentCrmTask,
} from '@/lib/types';
import { getInitialCrmStage, SHIPMENT_CRM_STAGES } from '@/lib/shipment-crm';
import allShipments from '@/data/all-shipments.json';
import initialShipments from '@/data/initial-shipments.json';

declare global {
  var __memoryShipments: Shipment[] | undefined;
  var __memoryShipmentCrm: Map<string, ShipmentCrmRecord> | undefined;
}

if (!global.__memoryShipments) {
  global.__memoryShipments = [
    ...((allShipments && allShipments.length > 0 ? allShipments : initialShipments) as Shipment[]),
  ];
}

if (!global.__memoryShipmentCrm) {
  global.__memoryShipmentCrm = new Map();
}

const allowedStages = new Set<string>(SHIPMENT_CRM_STAGES.map((stage) => stage.id));

function createEmptyRecord(
  shipment: Pick<Shipment, 'id' | 'arac_durumu'>
): ShipmentCrmRecord {
  return {
    shipment_id: shipment.id,
    stage: getInitialCrmStage(shipment.arac_durumu),
    notes: [],
    tasks: [],
    activity: [],
    updated_at: new Date().toISOString(),
  };
}

function appendActivity(
  record: ShipmentCrmRecord,
  type: ShipmentCrmActivity['type'],
  description: string,
  actor: string
) {
  record.activity = [
    ...record.activity,
    { id: randomUUID(), type, description, actor, createdAt: new Date().toISOString() },
  ];
}

function errorResponse(message: string, status: number) {
  return NextResponse.json({ error: message }, { status });
}

function privateRecordsResponse(records: ShipmentCrmRecord[]) {
  return NextResponse.json(
    { records },
    { headers: { 'Cache-Control': 'private, no-store' } }
  );
}

export async function GET() {
  const user = await getSessionUser();
  if (!user) return errorResponse('Oturum doğrulanamadı. Lütfen yeniden giriş yapın.', 401);

  const supabase = getSupabaseAdmin();
  if (supabase) {
    const records: ShipmentCrmRecord[] = [];
    const pageSize = 1000;
    for (let offset = 0; ; offset += pageSize) {
      const { data, error } = await supabase
        .from('shipment_crm')
        .select('*')
        .order('shipment_id', { ascending: true })
        .range(offset, offset + pageSize - 1);

      if (error) {
        return errorResponse(
          `CRM verileri okunamadı: ${error.message}. Supabase CRM migration'ının çalıştırıldığını kontrol edin.`,
          503
        );
      }

      records.push(...((data || []) as ShipmentCrmRecord[]));
      if (!data || data.length < pageSize) break;
    }

    if (user.role === 'admin') return privateRecordsResponse(records);

    const authorizedShipmentIds = new Set<string>();
    for (let offset = 0; ; offset += pageSize) {
      const { data, error } = await supabase
        .from('shipments')
        .select('id, personel')
        .order('id', { ascending: true })
        .range(offset, offset + pageSize - 1);
      if (error) {
        return errorResponse(`Yetkili sevkiyatlar okunamadı: ${error.message}`, 503);
      }

      for (const shipment of data || []) {
        if (
          normalizePersonnel(String(shipment.personel || '')) ===
          normalizePersonnel(user.username)
        ) {
          authorizedShipmentIds.add(String(shipment.id));
        }
      }
      if (!data || data.length < pageSize) break;
    }

    return privateRecordsResponse(
      records.filter((record) => authorizedShipmentIds.has(record.shipment_id))
    );
  }

  if (requiresSupabaseAdmin()) {
    return errorResponse(
      'CRM için sunucu tarafında SUPABASE_SERVICE_ROLE_KEY yapılandırılmalıdır.',
      503
    );
  }

  const authorizedShipmentIds = new Set(
    user.role === 'admin'
      ? global.__memoryShipments!.map((shipment) => shipment.id)
      : global.__memoryShipments!
          .filter(
            (shipment) =>
              normalizePersonnel(shipment.personel) === normalizePersonnel(user.username)
          )
          .map((shipment) => shipment.id)
  );
  return privateRecordsResponse(
    Array.from(global.__memoryShipmentCrm!.values()).filter((record) =>
      authorizedShipmentIds.has(record.shipment_id)
    )
  );
}

export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) return errorResponse('Oturum doğrulanamadı. Lütfen yeniden giriş yapın.', 401);

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return errorResponse('İstek gövdesi geçerli JSON olmalıdır.', 400);
  }

  const shipmentId = typeof body.shipmentId === 'string' ? body.shipmentId.trim() : '';
  const action = body.action;
  if (!shipmentId || typeof action !== 'string') {
    return errorResponse('Sevkiyat numarası ve işlem türü gereklidir.', 400);
  }

  const supabase = getSupabaseAdmin();
  if (requiresSupabaseAdmin() && !supabase) {
    return errorResponse(
      'CRM için sunucu tarafında SUPABASE_SERVICE_ROLE_KEY yapılandırılmalıdır.',
      503
    );
  }
  let shipment: Pick<Shipment, 'id' | 'personel' | 'arac_durumu'> | undefined;
  let record: ShipmentCrmRecord;

  if (supabase) {
    const { data: shipmentRow, error: shipmentError } = await supabase
      .from('shipments')
      .select('id, personel, arac_durumu')
      .eq('id', shipmentId)
      .maybeSingle();

    if (shipmentError) {
      return errorResponse(`Sevkiyat doğrulanamadı: ${shipmentError.message}`, 500);
    }
    if (!shipmentRow) return errorResponse('Sevkiyat bulunamadı.', 404);
    shipment = shipmentRow as Pick<Shipment, 'id' | 'personel' | 'arac_durumu'>;

    const { data: crmRow, error: crmError } = await supabase
      .from('shipment_crm')
      .select('*')
      .eq('shipment_id', shipmentId)
      .maybeSingle();
    if (crmError) {
      return errorResponse(
        `CRM verisi okunamadı: ${crmError.message}. Supabase CRM migration'ını çalıştırın.`,
        503
      );
    }

    record = (crmRow as ShipmentCrmRecord | null) || createEmptyRecord(shipment);
    record.notes = Array.isArray(record.notes) ? record.notes : [];
    record.tasks = Array.isArray(record.tasks) ? record.tasks : [];
    record.activity = Array.isArray(record.activity) ? record.activity : [];
  } else {
    const localShipment = global.__memoryShipments!.find((item) => item.id === shipmentId);
    if (!localShipment) return errorResponse('Sevkiyat bulunamadı.', 404);
    shipment = localShipment;
    record =
      global.__memoryShipmentCrm!.get(shipmentId) || createEmptyRecord(localShipment);
  }

  const canModify =
    user.role === 'admin' ||
    normalizePersonnel(user.username) === normalizePersonnel(String(shipment.personel || ''));
  if (!canModify) return errorResponse('Bu sevkiyatı güncelleme yetkiniz yok.', 403);

  const actor = user.full_name || user.username;
  switch (action) {
    case 'set_stage': {
      const stage = body.stage;
      if (typeof stage !== 'string' || !allowedStages.has(stage)) {
        return errorResponse('Geçerli bir CRM aşaması seçin.', 400);
      }
      const nextStage = stage as ShipmentCrmStage;
      if (record.stage !== nextStage) {
        const oldLabel =
          SHIPMENT_CRM_STAGES.find((item) => item.id === record.stage)?.label || record.stage;
        const newLabel =
          SHIPMENT_CRM_STAGES.find((item) => item.id === nextStage)?.label || nextStage;
        record = { ...record, stage: nextStage };
        appendActivity(record, 'stage_changed', `Aşama: ${oldLabel} → ${newLabel}`, actor);
      }
      break;
    }
    case 'add_note': {
      const text = typeof body.text === 'string' ? body.text.trim() : '';
      if (!text || text.length > 1200) {
        return errorResponse('Not 1–1200 karakter arasında olmalıdır.', 400);
      }
      const createdAt = new Date().toISOString();
      record = {
        ...record,
        notes: [...record.notes, { id: randomUUID(), text, author: actor, createdAt }],
      };
      appendActivity(record, 'note_added', 'Sevkiyat notu eklendi', actor);
      break;
    }
    case 'add_task': {
      const title = typeof body.title === 'string' ? body.title.trim() : '';
      const rawDueAt = typeof body.dueAt === 'string' ? body.dueAt.trim() : '';
      const dueDate = rawDueAt ? new Date(rawDueAt) : null;
      if (!title || title.length > 200) {
        return errorResponse('Görev başlığı 1–200 karakter arasında olmalıdır.', 400);
      }
      if (rawDueAt && (!dueDate || Number.isNaN(dueDate.getTime()))) {
        return errorResponse('Görev için geçerli bir hatırlatma tarihi seçin.', 400);
      }
      const task: ShipmentCrmTask = {
        id: randomUUID(),
        title,
        dueAt: dueDate ? dueDate.toISOString() : null,
        completed: false,
        createdBy: actor,
        createdAt: new Date().toISOString(),
      };
      record = { ...record, tasks: [...record.tasks, task] };
      appendActivity(record, 'task_added', `Görev eklendi: ${title}`, actor);
      break;
    }
    case 'toggle_task': {
      const taskId = typeof body.taskId === 'string' ? body.taskId : '';
      const task = record.tasks.find((item) => item.id === taskId);
      if (!task) return errorResponse('Görev bulunamadı.', 404);
      const completed = !task.completed;
      record = {
        ...record,
        tasks: record.tasks.map((item) =>
          item.id === taskId ? { ...item, completed } : item
        ),
      };
      if (completed) appendActivity(record, 'task_completed', `Görev tamamlandı: ${task.title}`, actor);
      break;
    }
    default:
      return errorResponse('Desteklenmeyen CRM işlemi.', 400);
  }

  record.updated_at = new Date().toISOString();

  if (supabase) {
    const { data, error } = await supabase
      .from('shipment_crm')
      .upsert(record, { onConflict: 'shipment_id' })
      .select('*')
      .single();
    if (error || !data) {
      return errorResponse(`CRM kaydı kaydedilemedi: ${error?.message || 'Bilinmeyen hata'}`, 500);
    }
    return NextResponse.json({ record: data as ShipmentCrmRecord });
  }

  global.__memoryShipmentCrm!.set(shipmentId, record);
  return NextResponse.json({ record });
}
