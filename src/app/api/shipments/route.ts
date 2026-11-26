import { NextResponse } from 'next/server';
import { getSupabase, isSupabaseConfigured } from '@/lib/supabase';
import { Shipment } from '@/lib/types';
import { calculateProfit } from '@/lib/utils';
import initialShipments from '@/data/initial-shipments.json';
import allShipments from '@/data/all-shipments.json';

// Shared in-memory store for fallback mode when Supabase is not yet connected
declare global {
  // eslint-disable-next-line no-var
  var __memoryShipments: Shipment[] | undefined;
}

if (!global.__memoryShipments) {
  global.__memoryShipments = [...((allShipments && allShipments.length > 0 ? allShipments : initialShipments) as Shipment[])];
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);

  const ay = searchParams.get('ay');
  const personel = searchParams.get('personel');
  const firma = searchParams.get('firma');
  const durum = searchParams.get('durum');
  const alinanIl = searchParams.get('alinanIl');
  const teslimIl = searchParams.get('teslimIl');
  const startDate = searchParams.get('startDate');
  const endDate = searchParams.get('endDate');
  const search = searchParams.get('search')?.toLowerCase().trim();
  const page = parseInt(searchParams.get('page') || '1', 10);
  const limit = parseInt(searchParams.get('limit') || '50', 10);

  // 1. Try Supabase if configured
  if (isSupabaseConfigured()) {
    try {
      const supabase = getSupabase();
      if (supabase) {
        let query = supabase.from('shipments').select('*', { count: 'exact' });

        const isAllMonths = !ay || ay.toLowerCase() === 'all' || ay.toUpperCase() === 'TÜMÜ';
        if (!isAllMonths) {
          const ayNum = parseInt(ay, 10);
          if (!isNaN(ayNum)) {
            query = query.eq('ay', ayNum);
          }
        }
        if (personel && personel !== 'TÜMÜ') {
          query = query.ilike('personel', personel);
        }
        if (firma && firma !== 'TÜMÜ') {
          query = query.ilike('firma_ismi', `%${firma}%`);
        }
        if (durum && durum !== 'TÜMÜ') {
          query = query.eq('arac_durumu', durum);
        }
        if (alinanIl && alinanIl !== 'TÜMÜ') {
          query = query.eq('alinan_il', alinanIl);
        }
        if (teslimIl && teslimIl !== 'TÜMÜ') {
          query = query.eq('teslim_il', teslimIl);
        }
        if (startDate) {
          query = query.gte('tarih', startDate);
        }
        if (endDate) {
          query = query.lte('tarih', endDate);
        }
        if (search) {
          query = query.or(
            `firma_ismi.ilike.%${search}%,plaka.ilike.%${search}%,surucu.ilike.%${search}%,irs_fatura_detay.ilike.%${search}%`
          );
        }

        query = query
          .order('tarih', { ascending: false })
          .order('id', { ascending: false });

        // Supabase PostgREST varsayılan olarak tek istekte 1000 satır sınırı uygular.
        // limit > 1000 olduğunda tüm ayları eksiksiz getirmek için paralel paketlerle çek
        if (limit > 1000) {
          const PAGE_SIZE = 1000;
          const pagesNeeded = Math.min(Math.ceil(limit / PAGE_SIZE), 15);
          const chunkPromises = [];

          for (let p = 0; p < pagesNeeded; p++) {
            const chunkFrom = (page - 1) * limit + p * PAGE_SIZE;
            const chunkTo = chunkFrom + PAGE_SIZE - 1;

            let chunkQ = supabase.from('shipments').select('*');
            if (!isAllMonths) {
              const ayNum = parseInt(ay, 10);
              if (!isNaN(ayNum)) chunkQ = chunkQ.eq('ay', ayNum);
            }
            if (personel && personel !== 'TÜMÜ') chunkQ = chunkQ.ilike('personel', personel);
            if (firma && firma !== 'TÜMÜ') chunkQ = chunkQ.ilike('firma_ismi', `%${firma}%`);
            if (durum && durum !== 'TÜMÜ') chunkQ = chunkQ.eq('arac_durumu', durum);
            if (alinanIl && alinanIl !== 'TÜMÜ') chunkQ = chunkQ.eq('alinan_il', alinanIl);
            if (teslimIl && teslimIl !== 'TÜMÜ') chunkQ = chunkQ.eq('teslim_il', teslimIl);
            if (startDate) chunkQ = chunkQ.gte('tarih', startDate);
            if (endDate) chunkQ = chunkQ.lte('tarih', endDate);
            if (search) chunkQ = chunkQ.or(`firma_ismi.ilike.%${search}%,plaka.ilike.%${search}%,surucu.ilike.%${search}%,irs_fatura_detay.ilike.%${search}%`);

            chunkQ = chunkQ
              .order('tarih', { ascending: false })
              .order('id', { ascending: false })
              .range(chunkFrom, chunkTo);

            chunkPromises.push(chunkQ);
          }

          const chunkResults = await Promise.all(chunkPromises);
          const allData: Shipment[] = [];
          for (const res of chunkResults) {
            if (res.data && res.data.length > 0) {
              allData.push(...(res.data as Shipment[]));
            }
            if (!res.data || res.data.length < PAGE_SIZE) break;
          }

          return NextResponse.json(
            {
              shipments: allData,
              totalCount: allData.length,
              page,
              limit,
              source: 'supabase',
            },
            {
              headers: {
                'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
                'Pragma': 'no-cache',
                'Expires': '0',
              },
            }
          );
        }

        const from = (page - 1) * limit;
        const to = from + limit - 1;
        query = query.range(from, to);

        const { data, error, count } = await query;

        if (!error && data) {
          return NextResponse.json(
            {
              shipments: data as Shipment[],
              totalCount: count || data.length,
              page,
              limit,
              source: 'supabase',
            },
            {
              headers: {
                'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
                'Pragma': 'no-cache',
                'Expires': '0',
              },
            }
          );
        }
      }
    } catch (err) {
      console.warn('Supabase query error, falling back to local memory:', err);
    }
  }

  // 2. Local memory fallback
  let filtered = [...global.__memoryShipments!];
  filtered.sort((a, b) => {
    if (b.tarih !== a.tarih) return (b.tarih || '').localeCompare(a.tarih || '');
    return (b.id || '').localeCompare(a.id || '');
  });

  const isAllMonths = !ay || ay.toLowerCase() === 'all' || ay.toUpperCase() === 'TÜMÜ';
  if (!isAllMonths) {
    const ayNum = parseInt(ay, 10);
    if (!isNaN(ayNum)) {
      filtered = filtered.filter((s) => Number(s.ay) === ayNum);
    }
  }
  if (personel && personel !== 'TÜMÜ') {
    filtered = filtered.filter(
      (s) => s.personel && s.personel.toUpperCase() === personel.toUpperCase()
    );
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
  if (search) {
    filtered = filtered.filter(
      (s) =>
        (s.firma_ismi && s.firma_ismi.toLowerCase().includes(search)) ||
        (s.plaka && s.plaka.toLowerCase().includes(search)) ||
        (s.surucu && s.surucu.toLowerCase().includes(search)) ||
        (s.irs_fatura_detay && s.irs_fatura_detay.toLowerCase().includes(search))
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
    {
      headers: {
        'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
        'Pragma': 'no-cache',
        'Expires': '0',
      },
    }
  );
}

export async function POST(request: Request) {
  try {
    const body = await request.json();

    const {
      tarih = new Date().toISOString().split('T')[0],
      personel = 'SAVAŞ',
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

    if (!firma_ismi) {
      return NextResponse.json(
        { error: 'Firma ismi zorunludur.' },
        { status: 400 }
      );
    }

    const { kar, oran } = calculateProfit(alis, satis, komisyonlar);
    const ay = tarih ? parseInt(tarih.split('-')[1] || '1', 10) : 1;

    const newShipment: Shipment = {
      id: `SEV-${Date.now().toString().slice(-6)}`,
      ay,
      tarih,
      personel: personel.toUpperCase(),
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
      evraklar,
      created_at: new Date().toISOString(),
    };

    // If Supabase configured, insert into Supabase
    if (isSupabaseConfigured()) {
      const supabase = getSupabase();
      if (supabase) {
        const { error } = await supabase.from('shipments').insert([newShipment]);
        if (!error) {
          return NextResponse.json({ success: true, shipment: newShipment, source: 'supabase' });
        }
        console.error('Supabase insert error:', error);
      }
    }

    // Save to memory
    global.__memoryShipments!.unshift(newShipment);

    return NextResponse.json({ success: true, shipment: newShipment, source: 'local' });
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : 'Bilinmeyen hata';
    return NextResponse.json(
      { error: 'Sevkiyat eklenirken hata oluştu: ' + errorMsg },
      { status: 500 }
    );
  }
}
