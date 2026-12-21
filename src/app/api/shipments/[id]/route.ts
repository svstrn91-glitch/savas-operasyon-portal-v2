import { NextResponse } from 'next/server';
import { getSupabaseAdmin, requiresSupabaseAdmin } from '@/lib/supabase-admin';
import { getSessionUser } from '@/lib/session';
import { DriverDocument, Shipment, User } from '@/lib/types';
import { calculateProfit, normalizePersonnel } from '@/lib/utils';
import { normalizePlate } from '@/lib/documents';
import { extractDocumentStoragePath, sanitizeStorageKey } from '@/lib/storage';
import allShipments from '@/data/all-shipments.json';
import initialShipments from '@/data/initial-shipments.json';

export const preferredRegion = 'fra1';

declare global {
  var __memoryShipments: Shipment[] | undefined;
  var __signedDocUrlCache: Map<string, { url: string; expiresAt: number }> | undefined;
}

const SIGNED_URL_TTL_SECONDS = 600;
const SIGNED_URL_CACHE_MS = 5 * 60 * 1000;

function getSignedUrlCache(): Map<string, { url: string; expiresAt: number }> {
  if (!global.__signedDocUrlCache) {
    global.__signedDocUrlCache = new Map();
  }
  return global.__signedDocUrlCache;
}

if (!global.__memoryShipments) {
  global.__memoryShipments = [
    ...((allShipments && allShipments.length > 0 ? allShipments : initialShipments) as Shipment[]),
  ];
}

const ALLOWED_UPDATE_FIELDS = new Set([
  'tarih',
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
  'alis',
  'satis',
  'arac_durumu',
  'komisyonlar',
  'evraklar',
]);

function canAccessShipment(user: User, shipmentPersonel: string | null | undefined): boolean {
  return (
    user.role === 'admin' ||
    normalizePersonnel(user.username) === normalizePersonnel(shipmentPersonel)
  );
}

function buildPlateIlikePattern(normPlate: string): string {
  if (normPlate.length <= 4) return `%${normPlate}%`;
  return `${normPlate.slice(0, 2)}%${normPlate.slice(-3)}%`;
}

interface PgErrorLike {
  code?: string;
  message?: string;
}

function isTransientPgError(err: PgErrorLike | null | undefined): boolean {
  if (!err) return false;
  if (err.code === '57014' || err.code === '40P01' || err.code === '55P03') return true;
  return /statement timeout|deadlock detected|lock timeout/i.test(err.message || '');
}

async function withPgRetry<T extends { error: PgErrorLike | null }>(
  fn: () => PromiseLike<T>,
  maxAttempts = 3
): Promise<T> {
  const delays = [400, 1000];
  let lastResult = await fn();
  for (let attempt = 1; attempt < maxAttempts; attempt++) {
    if (!isTransientPgError(lastResult.error)) return lastResult;
    await new Promise((resolve) => setTimeout(resolve, delays[attempt - 1] ?? 1000));
    lastResult = await fn();
  }
  return lastResult;
}

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json(
      { error: 'Oturum doğrulanamadı. Lütfen yeniden giriş yapın.' },
      { status: 401 }
    );
  }

  const supabase = getSupabaseAdmin();
  if (requiresSupabaseAdmin() && !supabase) {
    return NextResponse.json(
      { error: 'Sunucu tarafında SUPABASE_SERVICE_ROLE_KEY yapılandırılmalıdır.' },
      { status: 503 }
    );
  }

  try {
    const { id } = await params;

    if (supabase) {
      // Optional plate prefetch hint allows running shipment + plate docs + storage list in ONE parallel roundtrip.
      // Authorization and exact plate match are still strictly verified against the DB shipment row below.
      const hintedNormPlate = normalizePlate(new URL(request.url).searchParams.get('plaka'));
      const hintedPattern = hintedNormPlate ? buildPlateIlikePattern(hintedNormPlate) : '';
      const hintedFolder = hintedNormPlate ? sanitizeStorageKey(hintedNormPlate) : '';

      const shipmentPromise = supabase
        .from('shipments')
        .select('plaka, personel, evraklar')
        .eq('id', id)
        .single();

      const prefetchedRowsPromise = hintedPattern
        ? supabase
            .from('shipments')
            .select('plaka, evraklar')
            .ilike('plaka', hintedPattern)
            .not('evraklar', 'is', null)
            .neq('evraklar', '[]')
        : null;

      const prefetchedStoragePromise = hintedFolder
        ? supabase.storage.from('driver-documents').list(hintedFolder, { limit: 100 })
        : null;

      const [shipmentRes, prefetchedRowsRes, prefetchedStorageRes] = await Promise.all([
        shipmentPromise,
        prefetchedRowsPromise ?? Promise.resolve(null),
        prefetchedStoragePromise ?? Promise.resolve(null),
      ]);

      const { data: shipment, error: shipmentError } = shipmentRes;
      if (shipmentError || !shipment) {
        return NextResponse.json(
          { error: shipmentError?.message || 'Sevkiyat bulunamadı.' },
          { status: 404 }
        );
      }

      if (!canAccessShipment(user, shipment.personel)) {
        return NextResponse.json(
          { error: 'Bu sevkiyatın evraklarını görüntüleme yetkiniz yok.' },
          { status: 403 }
        );
      }

      const normPlate = normalizePlate(shipment.plaka);
      if (!normPlate) {
        return NextResponse.json({
          success: true,
          documents: (shipment.evraklar || []) as DriverDocument[],
        });
      }

      const storageFolder = sanitizeStorageKey(normPlate);
      const hintMatched = Boolean(hintedNormPlate && hintedNormPlate === normPlate);

      let rowsResult = hintMatched ? prefetchedRowsRes : null;
      let storageResult = hintMatched ? prefetchedStorageRes : null;

      if (!rowsResult || (storageFolder && !storageResult)) {
        const platePattern = buildPlateIlikePattern(normPlate);
        const [fallbackRows, fallbackStorage] = await Promise.all([
          rowsResult
            ? Promise.resolve(rowsResult)
            : supabase
                .from('shipments')
                .select('plaka, evraklar')
                .ilike('plaka', platePattern)
                .not('evraklar', 'is', null)
                .neq('evraklar', '[]'),
          storageResult || !storageFolder
            ? Promise.resolve(storageResult)
            : supabase.storage.from('driver-documents').list(storageFolder, { limit: 100 }),
        ]);
        rowsResult = fallbackRows;
        storageResult = fallbackStorage;
      }

      if (rowsResult?.error) {
        return NextResponse.json(
          { error: `Plaka evrakları okunamadı: ${rowsResult.error.message}` },
          { status: 500 }
        );
      }

      const documents = new Map<string, DriverDocument>();
      const seenStoragePaths = new Set<string>();

      for (const document of (shipment.evraklar || []) as DriverDocument[]) {
        documents.set(document.id, document);
        const p = extractDocumentStoragePath(document.file_url);
        if (p) seenStoragePaths.add(p);
      }

      for (const row of rowsResult?.data || []) {
        if (normalizePlate(String(row.plaka || '')) !== normPlate) continue;
        for (const document of (row.evraklar || []) as DriverDocument[]) {
          documents.set(document.id, document);
          const p = extractDocumentStoragePath(document.file_url);
          if (p) seenStoragePaths.add(p);
        }
      }

      // 2. Include any files stored directly under driver-documents/<storageFolder>/ not yet linked in evraklar
      if (storageFolder && storageResult && !storageResult.error && Array.isArray(storageResult.data)) {
        for (const file of storageResult.data) {
          if (!file.name || file.name === '.emptyFolderPlaceholder') continue;
          const storagePath = `${storageFolder}/${file.name}`;
          if (seenStoragePaths.has(storagePath)) continue;

          const ext = file.name.split('.').pop()?.toLowerCase() || '';
          const inferredMime =
            (file.metadata as { mimetype?: string } | null)?.mimetype ||
            (ext === 'pdf'
              ? 'application/pdf'
              : ext === 'png'
                ? 'image/png'
                : ext === 'webp'
                  ? 'image/webp'
                  : 'image/jpeg');
          const cleanDisplayName = file.name.replace(/^\d+_/, '').replace(/_/g, ' ');
          const docId = `storage_${storageFolder}_${file.name}`;

          documents.set(docId, {
            id: docId,
            type: 'diger',
            name: cleanDisplayName || file.name,
            file_url: `/api/documents?path=${encodeURIComponent(storagePath)}`,
            file_type: inferredMime,
            file_size: (file.metadata as { size?: number } | null)?.size,
            uploaded_at: file.created_at || new Date().toISOString(),
            plaka: shipment.plaka,
          });
        }
      }

      // 3. Reuse 5-min cached signed URLs; batch-sign only uncached paths in ONE call
      const docList = Array.from(documents.values());
      const storagePaths = Array.from(
        new Set(
          docList
            .map((doc) => extractDocumentStoragePath(doc.file_url))
            .filter((p): p is string => Boolean(p))
        )
      );

      const urlCache = getSignedUrlCache();
      const now = Date.now();
      const signedUrlMap = new Map<string, string>();
      const pathsToSign: string[] = [];

      for (const path of storagePaths) {
        const cached = urlCache.get(path);
        if (cached && cached.expiresAt > now) {
          signedUrlMap.set(path, cached.url);
        } else {
          pathsToSign.push(path);
        }
      }

      if (pathsToSign.length > 0) {
        const { data: signedEntries } = await supabase.storage
          .from('driver-documents')
          .createSignedUrls(pathsToSign, SIGNED_URL_TTL_SECONDS);
        if (Array.isArray(signedEntries)) {
          const expiresAt = now + SIGNED_URL_CACHE_MS;
          for (const entry of signedEntries) {
            if (entry.path && entry.signedUrl) {
              signedUrlMap.set(entry.path, entry.signedUrl);
              urlCache.set(entry.path, { url: entry.signedUrl, expiresAt });
            }
          }
        }
      }

      const enrichedDocuments = docList.map((doc) => {
        const p = extractDocumentStoragePath(doc.file_url);
        const signedUrl = p ? signedUrlMap.get(p) : undefined;
        return signedUrl ? { ...doc, preview_url: signedUrl } : doc;
      });

      return NextResponse.json(
        { success: true, documents: enrichedDocuments },
        { headers: { 'Cache-Control': 'private, no-store' } }
      );
    }

    const shipment = global.__memoryShipments!.find((item) => item.id === id);
    if (!shipment) {
      return NextResponse.json({ error: 'Sevkiyat bulunamadı.' }, { status: 404 });
    }
    if (!canAccessShipment(user, shipment.personel)) {
      return NextResponse.json(
        { error: 'Bu sevkiyatın evraklarını görüntüleme yetkiniz yok.' },
        { status: 403 }
      );
    }

    const plate = normalizePlate(shipment.plaka);
    if (!plate) {
      return NextResponse.json({ success: true, documents: shipment.evraklar || [] });
    }

    const documents = new Map<string, DriverDocument>();
    for (const item of global.__memoryShipments!) {
      if (normalizePlate(item.plaka) !== plate) continue;
      for (const document of item.evraklar || []) {
        documents.set(document.id, document);
      }
    }
    return NextResponse.json(
      { success: true, documents: Array.from(documents.values()) },
      { headers: { 'Cache-Control': 'private, no-store' } }
    );
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : 'Bilinmeyen hata';
    return NextResponse.json({ error: `Evraklar okunamadı: ${errorMsg}` }, { status: 500 });
  }
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json(
      { error: 'Oturum doğrulanamadı. Lütfen yeniden giriş yapın.' },
      { status: 401 }
    );
  }

  const supabase = getSupabaseAdmin();
  if (requiresSupabaseAdmin() && !supabase) {
    return NextResponse.json(
      { error: 'Sunucu tarafında SUPABASE_SERVICE_ROLE_KEY yapılandırılmalıdır.' },
      { status: 503 }
    );
  }

  try {
    const { id } = await params;
    const rawUpdates = (await request.json()) as Record<string, unknown>;

    const updates: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(rawUpdates)) {
      if (ALLOWED_UPDATE_FIELDS.has(key)) {
        updates[key] = value;
      }
    }

    // Operators cannot reassign shipment ownership to another operator
    if (user.role !== 'admin') {
      delete updates.personel;
    } else if (typeof updates.personel === 'string') {
      updates.personel = updates.personel.trim().toLocaleUpperCase('tr-TR');
    }

    if (typeof updates.tarih === 'string' && updates.tarih) {
      updates.ay = parseInt(updates.tarih.split('-')[1] || '1', 10);
    }

    if (Array.isArray(updates.evraklar)) {
      updates.evraklar = (updates.evraklar as (DriverDocument & { preview_url?: string })[]).map(
        (doc) => {
          const copy = { ...doc };
          delete copy.preview_url;
          return copy;
        }
      );
    }

    updates.updated_at = new Date().toISOString();

    if (supabase) {
      const needsFinancialRecalc =
        updates.alis !== undefined ||
        updates.satis !== undefined ||
        updates.komisyonlar !== undefined;
      const isDocumentShrink =
        Array.isArray(updates.evraklar) && Array.isArray(rawUpdates.evraklar);

      const { data: existing, error: existingError } = await supabase
        .from('shipments')
        .select(needsFinancialRecalc ? '*' : 'id, personel, plaka, evraklar')
        .eq('id', id)
        .maybeSingle();

      if (existingError) {
        return NextResponse.json(
          { error: `Sevkiyat doğrulanamadı: ${existingError.message}` },
          { status: 500 }
        );
      }
      if (!existing) {
        return NextResponse.json({ error: 'Sevkiyat bulunamadı.' }, { status: 404 });
      }
      const existingRow = existing as unknown as Shipment;
      if (!canAccessShipment(user, existingRow.personel)) {
        return NextResponse.json(
          { error: 'Bu sevkiyatı güncelleme yetkiniz yok.' },
          { status: 403 }
        );
      }

      const prevDocCount = Array.isArray(existingRow.evraklar) ? existingRow.evraklar.length : 0;
      const nextDocCount = Array.isArray(updates.evraklar) ? updates.evraklar.length : prevDocCount;
      const isDeletingDocument = isDocumentShrink && nextDocCount < prevDocCount;

      if (needsFinancialRecalc) {
        const nextAlis = updates.alis !== undefined ? Number(updates.alis) || 0 : existingRow.alis;
        const nextSatis =
          updates.satis !== undefined ? Number(updates.satis) || 0 : existingRow.satis;
        const nextKomisyonlar =
          updates.komisyonlar !== undefined
            ? (updates.komisyonlar as Shipment['komisyonlar'])
            : existingRow.komisyonlar;
        const { kar, oran } = calculateProfit(nextAlis, nextSatis, nextKomisyonlar);
        updates.alis = nextAlis;
        updates.satis = nextSatis;
        updates.kar = kar;
        updates.oran = oran;
      }

      const { data, error } = await withPgRetry(() =>
        supabase.from('shipments').update(updates).eq('id', id).select().single()
      );

      if (error || !data) {
        return NextResponse.json(
          { error: error?.message || 'Sevkiyat güncellenemedi.' },
          { status: 500 }
        );
      }

      // Sync ONLY sibling rows that already hold non-empty evraklar (GET/stats aggregate per plate)
      if (updates.evraklar !== undefined) {
        const plate = typeof updates.plaka === 'string' ? updates.plaka : data.plaka;
        const normTargetPlate = normalizePlate(plate);
        if (plate && typeof plate === 'string' && normTargetPlate) {
          const platePattern = buildPlateIlikePattern(normTargetPlate);
          const { data: candidateRows, error: candidateError } = await withPgRetry(() =>
            supabase
              .from('shipments')
              .select('id, plaka')
              .ilike('plaka', platePattern)
              .neq('id', id)
              .not('evraklar', 'is', null)
              .neq('evraklar', '[]')
              .limit(200)
          );

          if (candidateError) {
            console.warn(
              `[PUT /api/shipments/${id}] Kardeş plaka evrakları okunamadı:`,
              candidateError.message
            );
            if (isDeletingDocument) {
              return NextResponse.json(
                { error: `Plakaya bağlı evraklar güncellenemedi: ${candidateError.message}` },
                { status: 500 }
              );
            }
          } else {
            const matchingIds = (candidateRows || [])
              .filter((row) => normalizePlate(String(row.plaka || '')) === normTargetPlate)
              .map((row) => String(row.id));

            const SIBLING_CHUNK_SIZE = 25;
            for (let i = 0; i < matchingIds.length; i += SIBLING_CHUNK_SIZE) {
              const idChunk = matchingIds.slice(i, i + SIBLING_CHUNK_SIZE);
              const { error: plateUpdateError } = await withPgRetry(() =>
                supabase
                  .from('shipments')
                  .update({ evraklar: updates.evraklar })
                  .in('id', idChunk)
              );
              if (plateUpdateError) {
                console.warn(
                  `[PUT /api/shipments/${id}] Kardeş plaka evrak paketi güncellenemedi:`,
                  plateUpdateError.message
                );
                if (isDeletingDocument) {
                  return NextResponse.json(
                    { error: `Plakaya bağlı evraklar güncellenemedi: ${plateUpdateError.message}` },
                    { status: 500 }
                  );
                }
              }
            }
          }
        }
      }

      return NextResponse.json({ success: true, shipment: data, source: 'supabase' });
    }

    const index = global.__memoryShipments!.findIndex((s) => s.id === id);
    if (index === -1) {
      return NextResponse.json({ error: 'Sevkiyat bulunamadı.' }, { status: 404 });
    }

    const existing = global.__memoryShipments![index];
    if (!canAccessShipment(user, existing.personel)) {
      return NextResponse.json(
        { error: 'Bu sevkiyatı güncelleme yetkiniz yok.' },
        { status: 403 }
      );
    }

    if (
      updates.alis !== undefined ||
      updates.satis !== undefined ||
      updates.komisyonlar !== undefined
    ) {
      const nextAlis = updates.alis !== undefined ? Number(updates.alis) || 0 : existing.alis;
      const nextSatis = updates.satis !== undefined ? Number(updates.satis) || 0 : existing.satis;
      const nextKomisyonlar =
        updates.komisyonlar !== undefined
          ? (updates.komisyonlar as Shipment['komisyonlar'])
          : existing.komisyonlar;
      const { kar, oran } = calculateProfit(nextAlis, nextSatis, nextKomisyonlar);
      updates.alis = nextAlis;
      updates.satis = nextSatis;
      updates.kar = kar;
      updates.oran = oran;
    }

    global.__memoryShipments![index] = {
      ...existing,
      ...(updates as Partial<Shipment>),
    };

    return NextResponse.json({
      success: true,
      shipment: global.__memoryShipments![index],
      source: 'local',
    });
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : 'Bilinmeyen hata';
    return NextResponse.json(
      { error: 'Sevkiyat güncellenirken hata: ' + errorMsg },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json(
      { error: 'Oturum doğrulanamadı. Lütfen yeniden giriş yapın.' },
      { status: 401 }
    );
  }

  const supabase = getSupabaseAdmin();
  if (requiresSupabaseAdmin() && !supabase) {
    return NextResponse.json(
      { error: 'Sunucu tarafında SUPABASE_SERVICE_ROLE_KEY yapılandırılmalıdır.' },
      { status: 503 }
    );
  }

  try {
    const { id } = await params;

    if (supabase) {
      const { data: existing, error: existingError } = await supabase
        .from('shipments')
        .select('id, personel')
        .eq('id', id)
        .maybeSingle();

      if (existingError) {
        return NextResponse.json(
          { error: `Sevkiyat doğrulanamadı: ${existingError.message}` },
          { status: 500 }
        );
      }
      if (!existing) {
        return NextResponse.json({ error: 'Sevkiyat bulunamadı.' }, { status: 404 });
      }
      if (!canAccessShipment(user, existing.personel)) {
        return NextResponse.json(
          { error: 'Bu sevkiyatı silme yetkiniz yok.' },
          { status: 403 }
        );
      }

      const { error } = await supabase.from('shipments').delete().eq('id', id);
      if (error) {
        return NextResponse.json(
          { error: `Sevkiyat silinemedi: ${error.message}` },
          { status: 500 }
        );
      }
      return NextResponse.json({
        success: true,
        message: 'Sevkiyat silindi.',
        source: 'supabase',
      });
    }

    const index = global.__memoryShipments!.findIndex((s) => s.id === id);
    if (index === -1) {
      return NextResponse.json({ error: 'Sevkiyat bulunamadı.' }, { status: 404 });
    }
    if (!canAccessShipment(user, global.__memoryShipments![index].personel)) {
      return NextResponse.json(
        { error: 'Bu sevkiyatı silme yetkiniz yok.' },
        { status: 403 }
      );
    }

    global.__memoryShipments!.splice(index, 1);
    global.__memoryShipmentCrm?.delete(id);
    return NextResponse.json({ success: true, message: 'Sevkiyat silindi.', source: 'local' });
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : 'Bilinmeyen hata';
    return NextResponse.json(
      { error: 'Sevkiyat silinirken hata: ' + errorMsg },
      { status: 500 }
    );
  }
}
