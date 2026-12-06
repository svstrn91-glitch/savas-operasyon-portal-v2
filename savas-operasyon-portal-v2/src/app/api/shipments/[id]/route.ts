import { NextResponse } from 'next/server';
import { getSupabase, isSupabaseConfigured } from '@/lib/supabase';
import { Shipment } from '@/lib/types';
import { calculateProfit } from '@/lib/utils';
import initialShipments from '@/data/initial-shipments.json';

// Shared memory reference
declare global {
  // eslint-disable-next-line no-var
  var __memoryShipments: Shipment[] | undefined;
}

if (!global.__memoryShipments) {
  global.__memoryShipments = [...(initialShipments as Shipment[])];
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

        if (!error && data) {
          // Eğer evraklar güncellendiyse ve plaka mevcutsa, aynı plakaya sahip tüm işlerin evraklarını da bulutta eşitle
          if (updates.evraklar !== undefined) {
            const plate = updates.plaka || data.plaka;
            if (plate && typeof plate === 'string' && plate.trim()) {
              await supabase
                .from('shipments')
                .update({ evraklar: updates.evraklar })
                .ilike('plaka', plate.trim());
            }
          }

          return NextResponse.json({ success: true, shipment: data, source: 'supabase' });
        }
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
