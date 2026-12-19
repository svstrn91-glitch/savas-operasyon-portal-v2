import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdmin, requiresSupabaseAdmin } from '@/lib/supabase-admin';
import { getSessionUser } from '@/lib/session';
import { isValidCronRequest } from '@/lib/request-auth';
import { generateDailyExecutiveSummary, sendTelegramMessage } from '@/lib/telegram';
import { getIstanbulDateString } from '@/lib/utils';
import { Shipment } from '@/lib/types';
import allShipments from '@/data/all-shipments.json';
import initialShipments from '@/data/initial-shipments.json';

export const preferredRegion = 'fra1';

type SupabaseAdminClient = NonNullable<ReturnType<typeof getSupabaseAdmin>>;

async function fetchMonthShipments(
  supabase: SupabaseAdminClient,
  monthNum: number
): Promise<Shipment[]> {
  const PAGE_SIZE = 1000;
  const MAX_PAGES = 10;
  const results: Shipment[] = [];

  for (let p = 0; p < MAX_PAGES; p++) {
    const { data, error } = await supabase
      .from('shipments')
      .select('id, ay, tarih, personel, alis, satis, kar, oran')
      .eq('ay', monthNum)
      .order('id', { ascending: true })
      .range(p * PAGE_SIZE, (p + 1) * PAGE_SIZE - 1);

    if (error || !data || data.length === 0) break;
    results.push(...(data as Shipment[]));
    if (data.length < PAGE_SIZE) break;
  }

  return results;
}

export async function GET(req: NextRequest) {
  return handleSummary(req);
}

export async function POST(req: NextRequest) {
  return handleSummary(req);
}

async function handleSummary(req: NextRequest) {
  const isCron = isValidCronRequest(req);
  if (!isCron) {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json(
        { success: false, error: 'Oturum doğrulanamadı. Lütfen giriş yapın.' },
        { status: 401 }
      );
    }
    if (user.role !== 'admin') {
      return NextResponse.json(
        { success: false, error: 'Telegram yönetici özeti yalnızca yöneticiler tarafından gönderilebilir.' },
        { status: 403 }
      );
    }
  }

  try {
    const { searchParams } = new URL(req.url);
    const targetDate = searchParams.get('date') || undefined;

    let shipments: Shipment[] = [];

    const supabase = getSupabaseAdmin();
    if (requiresSupabaseAdmin() && !supabase) {
      return NextResponse.json(
        {
          success: false,
          error: 'Sunucu tarafında SUPABASE_SERVICE_ROLE_KEY yapılandırılmamış.',
        },
        { status: 503 }
      );
    }

    if (supabase) {
      const effectiveDateStr = targetDate || getIstanbulDateString();
      const targetMonth = Number(effectiveDateStr.slice(5, 7));

      if (Number.isInteger(targetMonth) && targetMonth >= 1 && targetMonth <= 12) {
        shipments = await fetchMonthShipments(supabase, targetMonth);
      }

      if (!targetDate && shipments.length === 0) {
        const { data: latestRow } = await supabase
          .from('shipments')
          .select('ay')
          .order('tarih', { ascending: false })
          .limit(1);

        const latestAy = Number(latestRow?.[0]?.ay);
        if (Number.isInteger(latestAy) && latestAy >= 1 && latestAy <= 12) {
          shipments = await fetchMonthShipments(supabase, latestAy);
        }
      }
    } else {
      shipments = (
        allShipments && allShipments.length > 0 ? allShipments : initialShipments
      ) as Shipment[];
    }

    const message = generateDailyExecutiveSummary(shipments, targetDate);
    // Always send to server-configured TELEGRAM_CHAT_ID (never allow chatId override from query string)
    const result = await sendTelegramMessage(message);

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
      message: 'Günlük ve aylık yönetici özeti Telegram hesabınıza başarıyla iletildi!',
      timestamp: new Date().toISOString(),
    });
  } catch (err: unknown) {
    return NextResponse.json(
      { success: false, error: err instanceof Error ? err.message : String(err) },
      { status: 500 }
    );
  }
}
