import { NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/session';
import { getSupabaseAdmin, requiresSupabaseAdmin } from '@/lib/supabase-admin';
import { normalizePersonnel } from '@/lib/utils';
import { normalizePlate } from '@/lib/documents';
import { DriverDocument, Shipment } from '@/lib/types';
import salkeMetadata from '@/data/salke-metadata.json';
import allShipments from '@/data/all-shipments.json';
import initialShipments from '@/data/initial-shipments.json';

const MONTH_NAMES = [
  'Ocak',
  'Şubat',
  'Mart',
  'Nisan',
  'Mayıs',
  'Haziran',
  'Temmuz',
  'Ağustos',
  'Eylül',
  'Ekim',
  'Kasım',
  'Aralık',
];

interface MonthlyBucket {
  month: string;
  monthIndex: number;
  satis: number;
  kar: number;
  count: number;
}

function createEmptyMonthlyBuckets(): MonthlyBucket[] {
  return MONTH_NAMES.map((month, idx) => ({
    month,
    monthIndex: idx + 1,
    satis: 0,
    kar: 0,
    count: 0,
  }));
}

declare global {
  var __memoryShipments: Shipment[] | undefined;
}

export async function GET(request: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json(
      { error: 'Oturum doğrulanamadı. Lütfen yeniden giriş yapın.' },
      { status: 401 }
    );
  }

  const { searchParams } = new URL(request.url);
  const requestedPersonel = searchParams.get('personel');
  const firma = searchParams.get('firma');

  const isAdmin = user.role === 'admin';
  const normalizedTargetPersonel = !isAdmin
    ? normalizePersonnel(user.username)
    : requestedPersonel && requestedPersonel !== 'TÜMÜ'
      ? normalizePersonnel(requestedPersonel)
      : '';
  const targetFirmaLower =
    firma && firma !== 'TÜMÜ' ? firma.trim().toLocaleLowerCase('tr-TR') : '';

  const monthlyData = createEmptyMonthlyBuckets();
  const plateDocuments: Record<string, DriverDocument[]> = {};
  const allowedOperatorPlates = new Set<string>();
  const supabase = getSupabaseAdmin();

  if (supabase) {
    // 1. Get exact row count (filtered by firma when set) to fetch only the required chunks
    let countQuery = supabase.from('shipments').select('id', { count: 'exact', head: true });
    if (firma && firma !== 'TÜMÜ') {
      countQuery = countQuery.ilike('firma_ismi', firma.trim());
    }
    const { count, error: countError } = await countQuery;

    if (!countError && typeof count === 'number' && count > 0) {
      const PAGE_SIZE = 1000;
      const totalPages = Math.min(Math.ceil(count / PAGE_SIZE), 20);
      const chunkPromises = [];

      for (let p = 0; p < totalPages; p++) {
        let q = supabase
          .from('shipments')
          .select('ay, satis, kar, personel, firma_ismi, plaka')
          .order('id', { ascending: true })
          .range(p * PAGE_SIZE, (p + 1) * PAGE_SIZE - 1);
        if (firma && firma !== 'TÜMÜ') {
          q = q.ilike('firma_ismi', firma.trim());
        }
        chunkPromises.push(q);
      }

      const chunkResults = await Promise.all(chunkPromises);
      for (const res of chunkResults) {
        if (res.error || !res.data) continue;
        for (const row of res.data) {
          if (
            normalizedTargetPersonel &&
            normalizePersonnel(String(row.personel || '')) !== normalizedTargetPersonel
          ) {
            continue;
          }
          if (!isAdmin) {
            const normPlate = normalizePlate(String(row.plaka || ''));
            if (normPlate) allowedOperatorPlates.add(normPlate);
          }
          if (
            targetFirmaLower &&
            String(row.firma_ismi || '').trim().toLocaleLowerCase('tr-TR') !== targetFirmaLower
          ) {
            continue;
          }
          const ayNum = Number(row.ay);
          if (ayNum >= 1 && ayNum <= 12) {
            const bucket = monthlyData[ayNum - 1];
            bucket.satis += Number(row.satis) || 0;
            bucket.kar += Number(row.kar) || 0;
            bucket.count += 1;
          }
        }
      }
    }

    // 2. Collect all-year plate documents (tiny query: only rows where evraklar is non-empty)
    const { data: docRows } = await supabase
      .from('shipments')
      .select('plaka, evraklar')
      .not('evraklar', 'is', null)
      .neq('evraklar', '[]');

    const docsByPlate = new Map<string, Map<string, DriverDocument>>();
    for (const row of docRows || []) {
      const normPlate = normalizePlate(String(row.plaka || ''));
      if (!normPlate) continue;
      if (!isAdmin && !allowedOperatorPlates.has(normPlate)) continue;

      let bucket = docsByPlate.get(normPlate);
      if (!bucket) {
        bucket = new Map<string, DriverDocument>();
        docsByPlate.set(normPlate, bucket);
      }
      for (const doc of (row.evraklar || []) as DriverDocument[]) {
        if (doc && doc.id) bucket.set(doc.id, doc);
      }
    }
    for (const [normPlate, docMap] of docsByPlate.entries()) {
      if (docMap.size > 0) {
        plateDocuments[normPlate] = Array.from(docMap.values());
      }
    }
  } else if (!requiresSupabaseAdmin()) {
    const source =
      global.__memoryShipments ||
      ((allShipments && allShipments.length > 0 ? allShipments : initialShipments) as Shipment[]);
    for (const s of source) {
      if (
        normalizedTargetPersonel &&
        normalizePersonnel(s.personel) !== normalizedTargetPersonel
      ) {
        continue;
      }
      if (
        targetFirmaLower &&
        (s.firma_ismi || '').trim().toLocaleLowerCase('tr-TR') !== targetFirmaLower
      ) {
        continue;
      }
      const ayNum = Number(s.ay);
      if (ayNum >= 1 && ayNum <= 12) {
        const bucket = monthlyData[ayNum - 1];
        bucket.satis += Number(s.satis) || 0;
        bucket.kar += Number(s.kar) || 0;
        bucket.count += 1;
      }
    }
  }

  return NextResponse.json(
    {
      success: true,
      supabaseConfigured: Boolean(supabase),
      monthlyData,
      plateDocuments,
      metadata: {
        personnel: salkeMetadata.personnel || [],
        companies: salkeMetadata.companies || [],
        cities: salkeMetadata.cities || [],
        suppliers: salkeMetadata.suppliers || [],
      },
    },
    {
      headers: {
        'Cache-Control': 'private, no-store',
      },
    }
  );
}
