import { NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/session';
import { getSupabaseAdmin, requiresSupabaseAdmin } from '@/lib/supabase-admin';
import { getCachedStats, setCachedStats } from '@/lib/stats-cache';
import { normalizePersonnel } from '@/lib/utils';
import { normalizePlate } from '@/lib/documents';
import {
  DriverDocument,
  MonthlyStatPoint,
  Shipment,
  SilentCustomerItem,
  SilentCustomersSummary,
} from '@/lib/types';
import salkeMetadata from '@/data/salke-metadata.json';
import allShipments from '@/data/all-shipments.json';
import initialShipments from '@/data/initial-shipments.json';

export const preferredRegion = 'fra1';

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

function createEmptyMonthlyBuckets(): MonthlyStatPoint[] {
  return MONTH_NAMES.map((month, idx) => ({
    month,
    monthIndex: idx + 1,
    alis: 0,
    satis: 0,
    kar: 0,
    count: 0,
  }));
}

interface CompanyMonthEntry {
  name: string;
  count: number;
  satis: number;
  kar: number;
  lastDate: string;
  lastPersonel: string;
}

function recordCompanyEntry(
  companiesByMonth: Array<Map<string, CompanyMonthEntry>>,
  ayNum: number,
  firmaIsmi: string,
  satis: number,
  kar: number,
  tarih: string,
  personel: string
) {
  const trimmedName = firmaIsmi.trim();
  if (!trimmedName) return;
  const key = trimmedName.toLocaleLowerCase('tr-TR');
  const map = companiesByMonth[ayNum - 1];
  const existing = map.get(key);
  if (!existing) {
    map.set(key, {
      name: trimmedName,
      count: 1,
      satis,
      kar,
      lastDate: tarih,
      lastPersonel: personel,
    });
  } else {
    existing.count += 1;
    existing.satis += satis;
    existing.kar += kar;
    if (tarih && (!existing.lastDate || tarih > existing.lastDate)) {
      existing.lastDate = tarih;
      if (personel) existing.lastPersonel = personel;
    }
  }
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
  const ayParam = searchParams.get('ay');

  const isAdmin = user.role === 'admin';
  const normalizedTargetPersonel = !isAdmin
    ? normalizePersonnel(user.username)
    : requestedPersonel && requestedPersonel !== 'TÜMÜ'
      ? normalizePersonnel(requestedPersonel)
      : '';
  const targetFirmaLower =
    firma && firma !== 'TÜMÜ' ? firma.trim().toLocaleLowerCase('tr-TR') : '';

  const cacheKey = `${isAdmin ? 'admin' : normalizedTargetPersonel}|${normalizedTargetPersonel}|${targetFirmaLower}|${ayParam || 'auto'}`;
  const cachedResponse = getCachedStats<Record<string, unknown>>(cacheKey);
  if (cachedResponse) {
    return NextResponse.json(cachedResponse, {
      headers: {
        'Cache-Control': 'private, no-store',
        'X-Stats-Cache': 'HIT',
      },
    });
  }

  const monthlyData = createEmptyMonthlyBuckets();
  const companiesByMonth: Array<Map<string, CompanyMonthEntry>> = Array.from(
    { length: 12 },
    () => new Map<string, CompanyMonthEntry>()
  );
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
          .select('ay, tarih, alis, satis, kar, personel, firma_ismi, plaka')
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
            const alis = Number(row.alis) || 0;
            const satis = Number(row.satis) || 0;
            const kar = Number(row.kar) || 0;
            const bucket = monthlyData[ayNum - 1];
            bucket.alis += alis;
            bucket.satis += satis;
            bucket.kar += kar;
            bucket.count += 1;

            if (!targetFirmaLower) {
              recordCompanyEntry(
                companiesByMonth,
                ayNum,
                String(row.firma_ismi || ''),
                satis,
                kar,
                String(row.tarih || ''),
                String(row.personel || '')
              );
            }
          }
        }
      }
    }

    // 2. Load plate documents from dedicated plate_documents table (immune to Sheets row shifts)
    const { data: plateDocRows } = await supabase
      .from('plate_documents')
      .select('normalized_plate, documents');

    for (const row of plateDocRows || []) {
      const normPlate = normalizePlate(String(row.normalized_plate || ''));
      if (!normPlate) continue;
      if (!isAdmin && !allowedOperatorPlates.has(normPlate)) continue;
      const docs = Array.isArray(row.documents) ? (row.documents as DriverDocument[]) : [];
      if (docs.length > 0) {
        plateDocuments[normPlate] = docs;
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
        const alis = Number(s.alis) || 0;
        const satis = Number(s.satis) || 0;
        const kar = Number(s.kar) || 0;
        const bucket = monthlyData[ayNum - 1];
        bucket.alis += alis;
        bucket.satis += satis;
        bucket.kar += kar;
        bucket.count += 1;

        if (!targetFirmaLower) {
          recordCompanyEntry(
            companiesByMonth,
            ayNum,
            s.firma_ismi || '',
            satis,
            kar,
            s.tarih || '',
            s.personel || ''
          );
        }
      }
    }
  }

  let silentCustomers: SilentCustomersSummary | null = null;
  if (!targetFirmaLower) {
    const parsedAy = ayParam ? Number(ayParam) : NaN;
    let currentMonthIndex: number;
    if (Number.isInteger(parsedAy) && parsedAy >= 1 && parsedAy <= 12) {
      currentMonthIndex = parsedAy;
    } else {
      currentMonthIndex = 12;
      for (let i = monthlyData.length - 1; i >= 0; i--) {
        if (monthlyData[i].count > 0) {
          currentMonthIndex = monthlyData[i].monthIndex;
          break;
        }
      }
    }

    if (currentMonthIndex >= 2) {
      const prevMap = companiesByMonth[currentMonthIndex - 2];
      const currMap = companiesByMonth[currentMonthIndex - 1];
      const silentEntries: SilentCustomerItem[] = [];
      let totalPreviousSatis = 0;

      for (const [key, entry] of prevMap.entries()) {
        if (!currMap.has(key)) {
          totalPreviousSatis += entry.satis;
          silentEntries.push({
            name: entry.name,
            prevCount: entry.count,
            prevSatis: entry.satis,
            prevKar: entry.kar,
            lastDate: entry.lastDate,
            lastPersonel: entry.lastPersonel,
          });
        }
      }

      silentEntries.sort((a, b) => {
        if (b.prevSatis !== a.prevSatis) return b.prevSatis - a.prevSatis;
        return b.prevCount - a.prevCount;
      });

      silentCustomers = {
        currentMonth: MONTH_NAMES[currentMonthIndex - 1],
        previousMonth: MONTH_NAMES[currentMonthIndex - 2],
        totalSilentCount: silentEntries.length,
        totalPreviousSatis,
        items: silentEntries.slice(0, 15),
      };
    }
  }

  const responseBody = {
    success: true,
    supabaseConfigured: Boolean(supabase),
    monthlyData,
    silentCustomers,
    plateDocuments,
    metadata: {
      personnel: salkeMetadata.personnel || [],
      companies: salkeMetadata.companies || [],
      cities: salkeMetadata.cities || [],
      suppliers: salkeMetadata.suppliers || [],
    },
  };

  setCachedStats(cacheKey, responseBody);

  return NextResponse.json(responseBody, {
    headers: {
      'Cache-Control': 'private, no-store',
      'X-Stats-Cache': 'MISS',
    },
  });
}
