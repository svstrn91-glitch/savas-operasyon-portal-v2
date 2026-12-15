import { NextResponse } from 'next/server';
import { getSupabaseAdmin, requiresSupabaseAdmin } from '@/lib/supabase-admin';
import { getSessionUser } from '@/lib/session';
import { DriverDocument, Shipment, User } from '@/lib/types';
import { calculateProfit, normalizePersonnel } from '@/lib/utils';
import { normalizePlate } from '@/lib/documents';
import { extractDocumentStoragePath, sanitizeStorageKey } from '@/lib/storage';
import allShipments from '@/data/all-shipments.json';
import initialShipments from '@/data/initial-shipments.json';

declare global {
  var __memoryShipments: Shipment[] | undefined;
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

export async function GET(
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
      const { data: shipment, error: shipmentError } = await supabase
        .from('shipments')
        .select('plaka, personel, evraklar')
        .eq('id', id)
        .single();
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

      // 1. Fetch all shipments with non-empty evraklar and match via normalizePlate
      //    so spacing/hyphen variants (e.g. "34 MEK 669" vs "34MEK669", "81EB407 -81EU062" vs "81EB407-81EU062") always match.
      const { data: rows, error } = await supabase
        .from('shipments')
        .select('plaka, evraklar')
        .not('evraklar', 'is', null)
        .neq('evraklar', '[]');
      if (error) {
        return NextResponse.json(
          { error: `Plaka evrakları okunamadı: ${error.message}` },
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

      for (const row of rows || []) {
        if (normalizePlate(String(row.plaka || '')) !== normPlate) continue;
        for (const document of (row.evraklar || []) as DriverDocument[]) {
          documents.set(document.id, document);
          const p = extractDocumentStoragePath(document.file_url);
          if (p) seenStoragePaths.add(p);
        }
      }

      // 2. Also include any files stored directly under driver-documents/<sanitizedNormPlate>/ in Storage
      //    that are not yet linked in shipments.evraklar.
      const storageFolder = sanitizeStorageKey(normPlate);
      if (storageFolder) {
        const { data: storageFiles, error: storageError } = await supabase.storage
          .from('driver-documents')
          .list(storageFolder, { limit: 100 });
        if (!storageError && Array.isArray(storageFiles)) {
          for (const file of storageFiles) {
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
      }

      return NextResponse.json(
        { success: true, documents: Array.from(documents.values()) },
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

    updates.updated_at = new Date().toISOString();

    if (supabase) {
      const { data: existing, error: existingError } = await supabase
        .from('shipments')
        .select('*')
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

      const { data, error } = await supabase
        .from('shipments')
        .update(updates)
        .eq('id', id)
        .select()
        .single();

      if (error || !data) {
        return NextResponse.json(
          { error: error?.message || 'Sevkiyat güncellenemedi.' },
          { status: 500 }
        );
      }

      if (updates.evraklar !== undefined) {
        const plate = typeof updates.plaka === 'string' ? updates.plaka : data.plaka;
        const normTargetPlate = normalizePlate(plate);
        if (plate && typeof plate === 'string' && normTargetPlate) {
          // Match all formatting variants (spaces/hyphens) sharing the same normalized plate
          const prefix = normTargetPlate.slice(0, 2);
          const matchingIds: string[] = [];
          const pageSize = 1000;
          for (let offset = 0; offset < 15000; offset += pageSize) {
            const { data: candidateRows, error: scanError } = await supabase
              .from('shipments')
              .select('id, plaka')
              .ilike('plaka', `${prefix}%`)
              .order('id', { ascending: true })
              .range(offset, offset + pageSize - 1);
            if (scanError || !candidateRows) break;
            for (const row of candidateRows) {
              if (normalizePlate(String(row.plaka || '')) === normTargetPlate) {
                matchingIds.push(String(row.id));
              }
            }
            if (candidateRows.length < pageSize) break;
          }

          if (matchingIds.length > 0) {
            const { error: plateUpdateError } = await supabase
              .from('shipments')
              .update({ evraklar: updates.evraklar })
              .in('id', matchingIds);
            if (plateUpdateError) {
              return NextResponse.json(
                { error: `Plakaya bağlı evraklar güncellenemedi: ${plateUpdateError.message}` },
                { status: 500 }
              );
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
