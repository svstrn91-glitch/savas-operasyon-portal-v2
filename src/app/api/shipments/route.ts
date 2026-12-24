import { randomUUID } from 'node:crypto';
import { NextResponse } from 'next/server';
import { getSupabaseAdmin, requiresSupabaseAdmin } from '@/lib/supabase-admin';
import { getSessionUser } from '@/lib/session';
import { invalidateStatsCache } from '@/lib/stats-cache';
import { Shipment } from '@/lib/types';
import {
  calculateProfit,
  getCanonicalPersonnelName,
  getIstanbulDateString,
  normalizePersonnel,
} from '@/lib/utils';
import initialShipments from '@/data/initial-shipments.json';
import allShipments from '@/data/all-shipments.json';

export const preferredRegion = 'fra1';

declare global {
  var __memoryShipments: Shipment[] | undefined;
}

if (!global.__memoryShipments) {
  global.__memoryShipments = [
    ...((allShipments && allShipments.length > 0 ? allShipments : initialShipments) as Shipment[]),
  ];
}

function sanitizePostgrestSearch(raw: string): string {
  return raw.replace(/[,()*%]/g, ' ').trim();
}

const PRIVATE_NO_STORE_HEADERS = {
  'Cache-Control': 'private, no-store, no-cache, must-revalidate',
  Pragma: 'no-cache',
  Expires: '0',
};

export async function GET(request: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json(
      { error: 'Oturum doğrulanamadı. Lütfen yeniden giriş yapın.' },
      { status: 401 }
    );
  }

  const { searchParams } = new URL(request.url);

  const ay = searchParams.get('ay');
  const requestedPersonel = searchParams.get('personel');
  const firma = searchParams.get('firma');
  const durum = searchParams.get('durum');
  const alinanIl = searchParams.get('alinanIl');
  const teslimIl = searchParams.get('teslimIl');
  const startDate = searchParams.get('startDate');
  const endDate = searchParams.get('endDate');
  const searchRaw = searchParams.get('search')?.toLowerCase().trim() || '';
  const search = sanitizePostgrestSearch(searchRaw);
  const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10) || 1);
  const limit = Math.min(15000, Math.max(1, parseInt(searchParams.get('limit') || '50', 10) || 50));

  const isAdmin = user.role === 'admin';
  const normalizedUser = normalizePersonnel(user.username);
  const effectivePersonel = isAdmin ? requestedPersonel : null;

  const supabase = getSupabaseAdmin();
  if (requiresSupabaseAdmin() && !supabase) {
    return NextResponse.json(
      { error: 'Sevkiyat API’si için sunucu tarafında SUPABASE_SERVICE_ROLE_KEY yapılandırılmalıdır.' },
      { status: 503 }
    );
  }

  // 1. Supabase (service_role)
  if (supabase) {
    try {
      const isAllMonths = !ay || ay.toLowerCase() === 'all' || ay.toUpperCase() === 'TÜMÜ';
      const ayNum = !isAllMonths ? parseInt(ay, 10) : NaN;

      const buildFilteredQuery = (withCount: boolean) => {
        let q = withCount
          ? supabase.from('shipments').select('*', { count: 'exact' })
          : supabase.from('shipments').select('*');
        if (!isAllMonths && !isNaN(ayNum)) q = q.eq('ay', ayNum);
        if (effectivePersonel && effectivePersonel !== 'TÜMÜ') {
          q = q.ilike('personel', effectivePersonel);
        }
        if (firma && firma !== 'TÜMÜ') q = q.ilike('firma_ismi', `%${firma}%`);
        if (durum && durum !== 'TÜMÜ') q = q.eq('arac_durumu', durum);
        if (alinanIl && alinanIl !== 'TÜMÜ') q = q.eq('alinan_il', alinanIl);
        if (teslimIl && teslimIl !== 'TÜMÜ') q = q.eq('teslim_il', teslimIl);
        if (startDate) q = q.gte('tarih', startDate);
        if (endDate) q = q.lte('tarih', endDate);
        if (search) {
          q = q.or(
            `firma_ismi.ilike.%${search}%,plaka.ilike.%${search}%,surucu.ilike.%${search}%,irs_fatura_detay.ilike.%${search}%`
          );
        }
        return q;
      };

      // Fetch sequentially in 1000-row chunks and stop as soon as a chunk is partial
      // (avoids 15 parallel queries AND allows exact Turkish-safe personnel scoping for operators)
      const PAGE_SIZE = 1000;
      const shouldPaginateChunks = limit > PAGE_SIZE || !isAdmin;

      if (shouldPaginateChunks) {
        const collected: Shipment[] = [];
        const maxRowsToScan = 15000;
        const startOffset = isAdmin ? (page - 1) * limit : 0;

        for (let offset = startOffset; offset < startOffset + maxRowsToScan; offset += PAGE_SIZE) {
          const chunkQ = buildFilteredQuery(false)
            .order('tarih', { ascending: false })
            .order('id', { ascending: false })
            .range(offset, offset + PAGE_SIZE - 1);

          const { data, error } = await chunkQ;
          if (error) {
            return NextResponse.json(
              { error: `Sevkiyatlar okunamadı: ${error.message}` },
              { status: 500 }
            );
          }

          const rows = (data || []) as Shipment[];
          if (isAdmin) {
            collected.push(...rows);
            if (collected.length >= limit) break;
          } else {
            for (const row of rows) {
              if (normalizePersonnel(row.personel) === normalizedUser) {
                collected.push(row);
              }
            }
          }

          if (rows.length < PAGE_SIZE) break;
        }

        const totalCount = collected.length;
        const resultRows = isAdmin
          ? collected.slice(0, limit)
          : collected.slice((page - 1) * limit, page * limit);

        return NextResponse.json(
          {
            shipments: resultRows,
            totalCount,
            page,
            limit,
            source: 'supabase',
          },
          { headers: PRIVATE_NO_STORE_HEADERS }
        );
      }

      const from = (page - 1) * limit;
      const to = from + limit - 1;
      const query = buildFilteredQuery(true)
        .order('tarih', { ascending: false })
        .order('id', { ascending: false })
        .range(from, to);

      const { data, error, count } = await query;
      if (error) {
        return NextResponse.json(
          { error: `Sevkiyatlar okunamadı: ${error.message}` },
          { status: 500 }
        );
      }

      return NextResponse.json(
        {
          shipments: (data || []) as Shipment[],
          totalCount: count ?? (data?.length || 0),
          page,
          limit,
          source: 'supabase',
        },
        { headers: PRIVATE_NO_STORE_HEADERS }
      );
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : 'Bilinmeyen hata';
      return NextResponse.json(
        { error: `Veritabanı sorgu hatası: ${errorMsg}` },
        { status: 500 }
      );
    }
  }

  // 2. Local memory fallback (only in non-production without Supabase URL)
  let filtered = [...global.__memoryShipments!];
  filtered.sort((a, b) => {
    if (b.tarih !== a.tarih) return (b.tarih || '').localeCompare(a.tarih || '');
    return (b.id || '').localeCompare(a.id || '');
  });

  if (!isAdmin) {
    filtered = filtered.filter((s) => normalizePersonnel(s.personel) === normalizedUser);
  } else if (effectivePersonel && effectivePersonel !== 'TÜMÜ') {
    const normalizedFilter = normalizePersonnel(effectivePersonel);
    filtered = filtered.filter((s) => normalizePersonnel(s.personel) === normalizedFilter);
  }

  const isAllMonths = !ay || ay.toLowerCase() === 'all' || ay.toUpperCase() === 'TÜMÜ';
  if (!isAllMonths) {
    const ayNum = parseInt(ay, 10);
    if (!isNaN(ayNum)) {
      filtered = filtered.filter((s) => Number(s.ay) === ayNum);
    }
  }
  if (firma && firma !== 'TÜMÜ') {
    filtered = filtered.filter(
      (s) => s.firma_ismi && s.firma_ismi.toLowerCase().includes(firma.toLowerCase())
    );
  }
  if (durum && durum !== 'TÜMÜ') {
    filtered = filtered.filter((s) => s.arac_durumu === durum);
  }
  if (alinanIl && alinanIl !== 'TÜMÜ') {
    filtered = filtered.filter((s) => s.alinan_il === alinanIl);
  }
  if (teslimIl && teslimIl !== 'TÜMÜ') {
    filtered = filtered.filter((s) => s.teslim_il === teslimIl);
  }
  if (startDate) {
    filtered = filtered.filter((s) => s.tarih >= startDate);
  }
  if (endDate) {
    filtered = filtered.filter((s) => s.tarih <= endDate);
  }
  if (searchRaw) {
    filtered = filtered.filter(
      (s) =>
        (s.firma_ismi && s.firma_ismi.toLowerCase().includes(searchRaw)) ||
        (s.plaka && s.plaka.toLowerCase().includes(searchRaw)) ||
        (s.surucu && s.surucu.toLowerCase().includes(searchRaw)) ||
        (s.irs_fatura_detay && s.irs_fatura_detay.toLowerCase().includes(searchRaw))
    );
  }

  const totalCount = filtered.length;
  const startIndex = (page - 1) * limit;
  const paginated = filtered.slice(startIndex, startIndex + limit);

  return NextResponse.json(
    {
      shipments: paginated,
      totalCount,
      page,
      limit,
      source: 'local',
    },
    { headers: PRIVATE_NO_STORE_HEADERS }
  );
}

export async function POST(request: Request) {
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
      { error: 'Sevkiyat oluşturmak için sunucu tarafında SUPABASE_SERVICE_ROLE_KEY yapılandırılmalıdır.' },
      { status: 503 }
    );
  }

  try {
    const body = await request.json();

    const {
      tarih = getIstanbulDateString(),
      personel = getCanonicalPersonnelName(user),
      firma_ismi,
      alinan_il = 'İSTANBUL(AVR)',
      alinan_ilce = '',
      teslim_il = 'İSTANBUL(AVR)',
      teslim_ilce = '',
      yuk_tipi = 'KOMPLE',
      arac_tipi = 'TIR',
      plaka = '',
      surucu = '',
      tel = '',
      tedarikci = '',
      irs_fatura_detay = '',
      alis = 0,
      satis = 0,
      arac_durumu = 'FATURA KESİLEBİLİR',
      evraklar = [],
      komisyonlar = {
        ali: 0,
        senol: 0,
        berat: 0,
        cuneyt: 0,
        betul: 0,
        ayten: 0,
        gokhan: 0,
        murat: 0,
      },
    } = body;

    if (!firma_ismi || typeof firma_ismi !== 'string' || !firma_ismi.trim()) {
      return NextResponse.json(
        { error: 'Firma ismi zorunludur.' },
        { status: 400 }
      );
    }

    // Operators can only create shipments under their own canonical personnel name
    const resolvedPersonel =
      user.role === 'admin'
        ? String(personel || 'SAVAŞ').trim().toLocaleUpperCase('tr-TR')
        : getCanonicalPersonnelName(user);

    const { kar, oran } = calculateProfit(alis, satis, komisyonlar);
    const ay = tarih ? parseInt(String(tarih).split('-')[1] || '1', 10) : 1;

    const newShipment: Shipment = {
      id: `PORTAL-${randomUUID().slice(0, 8).toUpperCase()}`,
      ay,
      tarih,
      personel: resolvedPersonel,
      firma_ismi: firma_ismi.trim(),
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
      alis: Number(alis) || 0,
      satis: Number(satis) || 0,
      kar,
      oran,
      arac_durumu,
      komisyonlar,
      evraklar: [],
      created_at: new Date().toISOString(),
    };

    if (supabase) {
      const { error } = await supabase.from('shipments').insert([newShipment]);
      if (error) {
        return NextResponse.json(
          { error: `Sevkiyat veritabanına kaydedilemedi: ${error.message}` },
          { status: 500 }
        );
      }

      const normPlate = String(plaka || '')
        .trim()
        .toUpperCase()
        .replace(/[^A-Z0-9ÇĞİÖŞÜ]/gi, '');
      if (normPlate && Array.isArray(evraklar) && evraklar.length > 0) {
        const cleanDocs = (evraklar as Array<Record<string, unknown>>).map((doc) => {
          const copy: Record<string, unknown> = { ...doc, plaka: String(plaka).trim() };
          delete copy.preview_url;
          return copy;
        });
        await supabase.from('plate_documents').upsert(
          {
            normalized_plate: normPlate,
            plaka: String(plaka).trim(),
            documents: cleanDocs,
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'normalized_plate' }
        );
      }

      invalidateStatsCache();
      return NextResponse.json({ success: true, shipment: newShipment, source: 'supabase' });
    }

    global.__memoryShipments!.unshift(newShipment);
    invalidateStatsCache();
    return NextResponse.json({ success: true, shipment: newShipment, source: 'local' });
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : 'Bilinmeyen hata';
    return NextResponse.json(
      { error: 'Sevkiyat eklenirken hata oluştu: ' + errorMsg },
      { status: 500 }
    );
  }
}
