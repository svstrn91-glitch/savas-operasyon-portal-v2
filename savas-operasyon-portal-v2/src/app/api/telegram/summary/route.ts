import { NextRequest, NextResponse } from 'next/server';
import { getSupabase, isSupabaseConfigured } from '@/lib/supabase';
import { generateDailyExecutiveSummary, sendTelegramMessage } from '@/lib/telegram';
import { Shipment } from '@/lib/types';
import allShipments from '@/data/all-shipments.json';
import initialShipments from '@/data/initial-shipments.json';

export async function GET(req: NextRequest) {
  return handleSummary(req);
}

export async function POST(req: NextRequest) {
  return handleSummary(req);
}

async function handleSummary(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const targetDate = searchParams.get('date') || undefined;
    const customChatId = searchParams.get('chatId') || undefined;

    let shipments: Shipment[] = [];

    // 1. Try fetching from Supabase
    if (isSupabaseConfigured()) {
      const supabase = getSupabase();
      if (supabase) {
        // Fetch up to 2000 most recent shipments
        const { data, error } = await supabase
          .from('shipments')
          .select('*')
          .order('tarih', { ascending: false })
          .limit(2000);

        if (!error && data && data.length > 0) {
          shipments = data as Shipment[];
        }
      }
    }

    // 2. Fallback to bundled data if Supabase had no rows
    if (shipments.length === 0) {
      shipments = (allShipments && allShipments.length > 0 ? allShipments : initialShipments) as Shipment[];
    }

    const message = generateDailyExecutiveSummary(shipments, targetDate);
    const result = await sendTelegramMessage(message, customChatId);

    if (!result.success) {
      return NextResponse.json(
        {
          success: false,
          error: result.error,
          message: 'Telegram mesajı gönderilemedi. Bot ile sohbeti başlattığınızdan emin olun.',
        },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      message: 'Günlük yönetici özeti Telegram hesabınıza başarıyla iletildi!',
      timestamp: new Date().toISOString(),
    });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || String(err) },
      { status: 500 }
    );
  }
}
