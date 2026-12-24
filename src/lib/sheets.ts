import 'server-only';
import { getSupabaseAdmin, requiresSupabaseAdmin } from './supabase-admin';
import { invalidateStatsCache } from './stats-cache';
import { Shipment, Commissions, ShipmentStatus } from './types';

export function getSheetsScriptUrl(): string {
  return (process.env.GOOGLE_SHEETS_SCRIPT_URL || '').trim();
}

export function parseDate(rawDate: unknown): string | null {
  if (!rawDate) return null;
  try {
    const d = new Date(String(rawDate));
    if (isNaN(d.getTime())) return null;
    return d.toLocaleDateString('en-CA', { timeZone: 'Europe/Istanbul' });
  } catch {
    return null;
  }
}

export function parseNumber(val: unknown): number {
  if (val === '' || val === null || val === undefined) return 0;
  const num = Number(val);
  return isNaN(num) ? 0 : num;
}

const EMBEDDED_TR_MOBILE_REGEX =
  /(?:\+?90|0)?\s*\(?5\d{2}\)?[\s.-]*\d{3}[\s.-]*\d{2}[\s.-]*\d{2}/;

function formatValidPhone(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  const digits = trimmed.replace(/\D/g, '');
  if (digits.length < 7) return '';

  let sub = '';
  if (digits.length === 10 && digits.startsWith('5')) {
    sub = digits;
  } else if (digits.length === 11 && digits.startsWith('05')) {
    sub = digits.slice(1);
  } else if (digits.length === 12 && digits.startsWith('905')) {
    sub = digits.slice(2);
  }

  if (sub) {
    return `0${sub.slice(0, 3)} ${sub.slice(3, 6)} ${sub.slice(6, 8)} ${sub.slice(8, 10)}`;
  }

  return trimmed;
}

export function normalizePhoneNumber(rawTel: unknown, rawSurucu?: unknown): string {
  const primary = formatValidPhone(String(rawTel ?? ''));
  if (primary) return primary;

  if (rawSurucu) {
    const match = String(rawSurucu).match(EMBEDDED_TR_MOBILE_REGEX);
    if (match?.[0]) {
      return formatValidPhone(match[0]);
    }
  }

  return '';
}

export function parseShipmentRow(row: unknown[], index: number): Shipment {
  const id = 'SEV-' + String(index).padStart(5, '0');
  const ay = parseNumber(row[0]) || 1;
  const tarih = parseDate(row[1]) || '';
  const personel = String(row[2] || '').trim();
  const firma_ismi = String(row[3] || '').trim();
  const alinan_il = String(row[4] || '').trim();
  const alinan_ilce = String(row[5] || '').trim();
  const teslim_il = String(row[6] || '').trim();
  const teslim_ilce = String(row[7] || '').trim();
  const yuk_tipi = String(row[8] || '').trim();
  const arac_tipi = String(row[9] || '').trim();
  const plaka = String(row[10] || '').trim();
  const surucu = String(row[11] || '').trim();
  const tel = normalizePhoneNumber(row[12], surucu);
  const tedarikci = String(row[13] || '').trim();
  const irs_fatura_detay = String(row[14] || '').trim();
  const alis = parseNumber(row[15]);
  const satis = parseNumber(row[16]);
  // Google Sheets'teki resmi KAR ve ORAN değerlerini doğrudan alıyoruz
  const kar = parseNumber(row[17]);
  const oran = parseNumber(row[18]);
  let arac_durumu = String(row[19] || '').trim() as ShipmentStatus;
  if (!arac_durumu) arac_durumu = 'FATURA KESİLEBİLİR';

  const komisyonlar: Commissions = {
    ali: parseNumber(row[20]),
    senol: parseNumber(row[21]),
    berat: parseNumber(row[22]),
    cuneyt: parseNumber(row[23]),
    betul: parseNumber(row[24]),
    ayten: parseNumber(row[25]),
    gokhan: parseNumber(row[26]),
    murat: parseNumber(row[27]),
  };

  return {
    id,
    ay,
    tarih,
    personel,
    firma_ismi,
    alinan_il,
    alinan_ilce,
    teslim_il,
    teslim_ilce,
    yuk_tipi,
    arac_tipi,
    plaka,
    surucu,
    tel,
    tedarikci,
    irs_fatura_detay,
    alis,
    satis,
    kar,
    oran,
    arac_durumu,
    komisyonlar,
  };
}

export interface SyncResult {
  success: boolean;
  totalRows: number;
  updatedRows?: number;
  importedToSupabase: number;
  deletedRows: number;
  durationMs: number;
  timestamp: string;
  error?: string;
}

const SYNC_SELECT_COLUMNS =
  'id, ay, tarih, personel, firma_ismi, alinan_il, alinan_ilce, teslim_il, teslim_ilce, yuk_tipi, arac_tipi, plaka, surucu, tel, tedarikci, irs_fatura_detay, alis, satis, kar, oran, arac_durumu, komisyonlar';

const SYNC_STRING_FIELDS = [
  'personel',
  'firma_ismi',
  'alinan_il',
  'alinan_ilce',
  'teslim_il',
  'teslim_ilce',
  'yuk_tipi',
  'arac_tipi',
  'plaka',
  'surucu',
  'tel',
  'tedarikci',
  'irs_fatura_detay',
  'arac_durumu',
] as const;

const COMMISSION_KEYS: Array<keyof Commissions> = [
  'ali',
  'senol',
  'berat',
  'cuneyt',
  'betul',
  'ayten',
  'gokhan',
  'murat',
];

function roundTo(val: unknown, decimals: number): number {
  const num = Number(val);
  if (!Number.isFinite(num)) return 0;
  const factor = Math.pow(10, decimals);
  return Math.round(num * factor) / factor;
}

function hasShipmentChanged(existing: Record<string, unknown>, incoming: Shipment): boolean {
  if ((Number(existing.ay) || 1) !== (Number(incoming.ay) || 1)) return true;

  const existingDate = String(existing.tarih ?? '').slice(0, 10);
  const incomingDate = String(incoming.tarih ?? '').slice(0, 10);
  if (existingDate !== incomingDate) return true;

  for (const field of SYNC_STRING_FIELDS) {
    const existingStr = String(existing[field] ?? '').trim();
    const incomingStr = String(incoming[field] ?? '').trim();
    if (existingStr !== incomingStr) return true;
  }

  if (roundTo(existing.alis, 2) !== roundTo(incoming.alis, 2)) return true;
  if (roundTo(existing.satis, 2) !== roundTo(incoming.satis, 2)) return true;
  if (roundTo(existing.kar, 2) !== roundTo(incoming.kar, 2)) return true;
  if (roundTo(existing.oran, 4) !== roundTo(incoming.oran, 4)) return true;

  const existingComms =
    existing.komisyonlar && typeof existing.komisyonlar === 'object'
      ? (existing.komisyonlar as Record<string, unknown>)
      : {};
  for (const key of COMMISSION_KEYS) {
    if (roundTo(existingComms[key], 2) !== roundTo(incoming.komisyonlar[key], 2)) {
      return true;
    }
  }

  return false;
}

export interface GlobalSyncState {
  isSyncInProgress: boolean;
  lastSyncStartTime: string | null;
  lastSyncResult: SyncResult | null;
}

declare global {
  var __salkeSyncState: GlobalSyncState | undefined;
  var __memoryShipments: Shipment[] | undefined;
}

export function getSyncState(): GlobalSyncState {
  if (!global.__salkeSyncState) {
    global.__salkeSyncState = {
      isSyncInProgress: false,
      lastSyncStartTime: null,
      lastSyncResult: null,
    };
  }
  return global.__salkeSyncState;
}

export function setSyncState(patch: Partial<GlobalSyncState>) {
  const current = getSyncState();
  Object.assign(current, patch);
}

export async function syncGoogleSheetsToDatabase(): Promise<SyncResult> {
  const startTime = Date.now();
  const targetUrl = getSheetsScriptUrl();

  setSyncState({
    isSyncInProgress: true,
    lastSyncStartTime: new Date().toISOString(),
  });

  try {
    if (!targetUrl) {
      throw new Error('GOOGLE_SHEETS_SCRIPT_URL ortam değişkeni yapılandırılmamış.');
    }

    const res = await fetch(targetUrl, {
      method: 'GET',
      headers: {
        Accept: 'application/json',
      },
    });

    if (!res.ok) {
      throw new Error(`Google Apps Script HTTP Hatası: ${res.status} ${res.statusText}`);
    }

    const json = (await res.json()) as { success?: boolean; data?: unknown[]; error?: string };
    if (!json.success || !Array.isArray(json.data)) {
      throw new Error(json.error || 'Google Sheets verisi alınamadı veya geçersiz format.');
    }

    const rawRows = json.data;
    const shipments: Shipment[] = [];
    for (let i = 1; i < rawRows.length; i++) {
      const row = rawRows[i];
      if (!Array.isArray(row)) continue;
      const parsed = parseShipmentRow(row, i);
      if (parsed.firma_ismi || parsed.alis > 0 || parsed.satis > 0 || parsed.personel || parsed.plaka) {
        shipments.push(parsed);
      }
    }

    if (shipments.length === 0) {
      throw new Error('Google Sheets verisinde geçerli sevkiyat kaydı bulunamadı.');
    }

    let importedCount = 0;
    let deletedCount = 0;
    let updatedCount = shipments.length;
    const supabase = getSupabaseAdmin();
    if (requiresSupabaseAdmin() && !supabase) {
      throw new Error('Sheets verisini kalıcı kaydetmek için SUPABASE_SERVICE_ROLE_KEY gereklidir.');
    }

    if (supabase) {
      const READ_CHUNK_SIZE = 1000;
      const WRITE_CHUNK_SIZE = 250;
      const existingMap = new Map<string, Record<string, unknown>>();

      // 1. Read existing rows once in paginated read-only batches (also gives us all IDs for pruning)
      for (let offset = 0; ; offset += READ_CHUNK_SIZE) {
        const { data, error } = await supabase
          .from('shipments')
          .select(SYNC_SELECT_COLUMNS)
          .order('id', { ascending: true })
          .range(offset, offset + READ_CHUNK_SIZE - 1);
        if (error) {
          throw new Error(`Supabase kayıtları kontrol edilemedi: ${error.message}`);
        }
        const rows = (data || []) as unknown as Record<string, unknown>[];
        for (const row of rows) {
          existingMap.set(String(row.id), row);
        }
        if (rows.length < READ_CHUNK_SIZE) break;
      }

      // 2. Only upsert rows that are brand-new or actually changed (prevents 11k-row write-lock storms)
      const changedShipments = shipments.filter((incoming) => {
        const existing = existingMap.get(incoming.id);
        return !existing || hasShipmentChanged(existing, incoming);
      });
      updatedCount = changedShipments.length;

      if (changedShipments.length > 0) {
        const chunks: Shipment[][] = [];
        for (let i = 0; i < changedShipments.length; i += WRITE_CHUNK_SIZE) {
          chunks.push(changedShipments.slice(i, i + WRITE_CHUNK_SIZE));
        }

        const CONCURRENCY = 2;
        for (let i = 0; i < chunks.length; i += CONCURRENCY) {
          const batch = chunks.slice(i, i + CONCURRENCY);
          const results = await Promise.all(
            batch.map(async (chunk, bIdx) => {
              const { error } = await supabase
                .from('shipments')
                .upsert(chunk, { onConflict: 'id' });
              if (error) {
                throw new Error(
                  `Supabase eşitleme paketi ${i + bIdx + 1} başarısız: ${error.message}`
                );
              }
              return chunk.length;
            })
          );
          importedCount += results.reduce((acc, count) => acc + count, 0);
        }
      }

      const sheetIds = new Set(shipments.map((shipment) => shipment.id));
      // Only prune stale Google Sheets rows (SEV-xxxxx), never delete manually created PORTAL-* rows
      const staleIds = Array.from(existingMap.keys()).filter(
        (id) => id.startsWith('SEV-') && !sheetIds.has(id)
      );
      for (let offset = 0; offset < staleIds.length; offset += WRITE_CHUNK_SIZE) {
        const idChunk = staleIds.slice(offset, offset + WRITE_CHUNK_SIZE);
        const { data, error } = await supabase
          .from('shipments')
          .delete()
          .in('id', idChunk)
          .select('id');
        if (error) {
          throw new Error(`Sheets’te olmayan kayıtlar silinemedi: ${error.message}`);
        }
        if (!data || data.length !== idChunk.length) {
          throw new Error(
            `Sheets’te olmayan kayıtların tamamı silinemedi (${data?.length || 0}/${idChunk.length}).`
          );
        }
        deletedCount += data.length;
      }
    } else if (typeof global !== 'undefined') {
      const sheetIds = new Set(shipments.map((shipment) => shipment.id));
      const previousShipments = global.__memoryShipments || [];
      const portalShipments = previousShipments.filter((s) => !s.id.startsWith('SEV-'));
      deletedCount = previousShipments.filter(
        (shipment) => shipment.id.startsWith('SEV-') && !sheetIds.has(shipment.id)
      ).length;
      global.__memoryShipments = [...portalShipments, ...[...shipments].reverse()];
    }

    if (supabase && importedCount !== updatedCount) {
      throw new Error(`Sheets verisinin tamamı kaydedilemedi (${importedCount}/${updatedCount}).`);
    }

    if (updatedCount > 0 || deletedCount > 0) {
      invalidateStatsCache();
    }

    const durationMs = Date.now() - startTime;
    const finalResult: SyncResult = {
      success: true,
      totalRows: shipments.length,
      updatedRows: updatedCount,
      importedToSupabase: importedCount,
      deletedRows: deletedCount,
      durationMs,
      timestamp: new Date().toISOString(),
    };
    setSyncState({
      isSyncInProgress: false,
      lastSyncResult: finalResult,
    });
    return finalResult;
  } catch (err: unknown) {
    console.error('Google Sheets Sync Hatası:', err);
    const errorResult: SyncResult = {
      success: false,
      totalRows: 0,
      importedToSupabase: 0,
      deletedRows: 0,
      durationMs: Date.now() - startTime,
      timestamp: new Date().toISOString(),
      error: err instanceof Error ? err.message : String(err),
    };
    setSyncState({
      isSyncInProgress: false,
      lastSyncResult: errorResult,
    });
    return errorResult;
  }
}
