import { NextResponse } from 'next/server';
import { getSupabase, isSupabaseConfigured } from '@/lib/supabase';
import { Shipment } from '@/lib/types';
import { DriverDocument } from '@/lib/types';
import { calculateProfit } from '@/lib/utils';
import { normalizePlate } from '@/lib/documents';
import initialShipments from '@/data/initial-shipments.json';

// Shared memory reference
declare global {
  // eslint-disable-next-line no-var
  var __memoryShipments: Shipment[] | undefined;
}

if (!global.__memoryShipments) {
  global.__memoryShipments = [...(initialShipments as Shipment[])];
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    if (isSupabaseConfigured()) {
      const supabase = getSupabase();
      if (!supabase) {
        return NextResponse.json({ error: 'Supabase bağlantısı kurulamadı.' }, { status: 503 });
      }

      const { data: shipment, error: shipmentError } = await supabase
        .from('shipments')
        .select('plaka')
        .eq('id', id)
        .single();
      if (shipmentError || !shipment) {
        return NextResponse.json({ error: shipmentError?.message || 'Sevkiyat bulunamadı.' }, { status: 404 });
      }

      const { data: rows, error } = await supabase
        .from('shipments')
        .select('evraklar')
        .ilike('plaka', shipment.plaka);
      if (error) {
        return NextResponse.json({ error: `Plaka evrakları okunamadı: ${error.message}` }, { status: 500 });
      }

      const documents = new Map<string, DriverDocument>();
      for (const row of rows || []) {
        for (const document of (row.evraklar || []) as DriverDocument[]) {
          documents.set(document.id, document);
        }
      }
      return NextResponse.json({ success: true, documents: Array.from(documents.values()) });
    }

    const shipment = global.__memoryShipments!.find((item) => item.id === id);
    if (!shipment) {
      return NextResponse.json({ error: 'Sevkiyat bulunamadı.' }, { status: 404 });
    }
    const plate = normalizePlate(shipment.plaka);
    const documents = new Map<string, DriverDocument>();
    for (const item of global.__memoryShipments!) {
      if (normalizePlate(item.plaka) !== plate) continue;
      for (const document of item.evraklar || []) {
        documents.set(document.id, document);
      }
    }
    return NextResponse.json({ success: true, documents: Array.from(documents.values()) });
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : 'Bilinmeyen hata';
    return NextResponse.json({ error: `Evraklar okunamadı: ${errorMsg}` }, { status: 500 });
  }
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const updates = await request.json();

    // Recalculate profit if alis or satis or komisyonlar changed
    if (updates.alis !== undefined || updates.satis !== undefined || updates.komisyonlar !== undefined) {
      const { kar, oran } = calculateProfit(
        updates.alis,
        updates.satis,
        updates.komisyonlar
      );
      updates.kar = kar;
      updates.oran = oran;
    }

    if (updates.tarih) {
      updates.ay = parseInt(updates.tarih.split('-')[1] || '1', 10);
    }

    updates.updated_at = new Date().toISOString();

    // Try Supabase if configured
    if (isSupabaseConfigured()) {
      const supabase = getSupabase();
      if (supabase) {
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

        // Aynı plakaya sahip tüm sevkiyatların evrak listesini eşitle.
        if (updates.evraklar !== undefined) {
          const plate = updates.plaka || data.plaka;
          if (plate && typeof plate === 'string' && plate.trim()) {
            const { error: plateUpdateError } = await supabase
              .from('shipments')
              .update({ evraklar: updates.evraklar })
              .ilike('plaka', plate.trim());
            if (plateUpdateError) {
              return NextResponse.json(
                { error: `Plakaya bağlı evraklar güncellenemedi: ${plateUpdateError.message}` },
                { status: 500 }
              );
            }
          }
        }

        return NextResponse.json({ success: true, shipment: data, source: 'supabase' });
      }
    }

    // Local memory update
    const index = global.__memoryShipments!.findIndex((s) => s.id === id);
    if (index !== -1) {
      global.__memoryShipments![index] = {
        ...global.__memoryShipments![index],
        ...updates,
      };
      return NextResponse.json({
        success: true,
        shipment: global.__memoryShipments![index],
        source: 'local',
      });
    }

    return NextResponse.json(
      { error: 'Sevkiyat bulunamadı.' },
      { status: 404 }
    );
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : 'Bilinmeyen hata';
    return NextResponse.json(
      { error: 'Sevkiyat güncellenirken hata: ' + errorMsg },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    if (isSupabaseConfigured()) {
      const supabase = getSupabase();
      if (supabase) {
        const { error } = await supabase.from('shipments').delete().eq('id', id);
        if (!error) {
          return NextResponse.json({ success: true, message: 'Sevkiyat silindi.', source: 'supabase' });
        }
      }
    }

    const index = global.__memoryShipments!.findIndex((s) => s.id === id);
    if (index !== -1) {
      global.__memoryShipments!.splice(index, 1);
      return NextResponse.json({ success: true, message: 'Sevkiyat silindi.', source: 'local' });
    }

    return NextResponse.json(
      { error: 'Sevkiyat bulunamadı.' },
      { status: 404 }
    );
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : 'Bilinmeyen hata';
    return NextResponse.json(
      { error: 'Sevkiyat silinirken hata: ' + errorMsg },
      { status: 500 }
    );
  }
}
