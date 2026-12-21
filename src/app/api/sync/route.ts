import { NextResponse } from 'next/server';
import { syncGoogleSheetsToDatabase, getSheetsScriptUrl } from '@/lib/sheets';
import { getSupabaseAdmin } from '@/lib/supabase-admin';
import { getSessionUser } from '@/lib/session';
import { isValidCronRequest } from '@/lib/request-auth';

// Vercel execution duration up to 300s
export const maxDuration = 300;
export const preferredRegion = 'fra1';

export async function GET(request: Request) {
  // Vercel Cron calls GET with Authorization: Bearer <CRON_SECRET>
  if (isValidCronRequest(request)) {
    const result = await syncGoogleSheetsToDatabase();
    return NextResponse.json(result, { status: result.success ? 200 : 502 });
  }

  const user = await getSessionUser();
  if (!user || user.role !== 'admin') {
    return NextResponse.json(
      { error: 'Yetkisiz erişim. Yönetici oturumu gereklidir.' },
      { status: user ? 403 : 401 }
    );
  }

  let dbCount = 0;
  const supabase = getSupabaseAdmin();
  if (supabase) {
    const { count } = await supabase
      .from('shipments')
      .select('id', { count: 'exact', head: true });
    dbCount = count || 0;
  }

  return NextResponse.json(
    {
      status: 'ready',
      configured: Boolean(getSheetsScriptUrl()),
      supabaseConfigured: Boolean(supabase),
      totalInDatabase: dbCount,
      scriptUrl: getSheetsScriptUrl() ? 'Configured' : 'Missing',
    },
    { headers: { 'Cache-Control': 'private, no-store' } }
  );
}

export async function POST(request: Request) {
  const isCron = isValidCronRequest(request);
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
        { success: false, error: 'Google Sheets eşitleme yalnızca yöneticiler tarafından çalıştırılabilir.' },
        { status: 403 }
      );
    }
  }

  try {
    // Always use server-configured GOOGLE_SHEETS_SCRIPT_URL (never accept arbitrary URLs from request body)
    const result = await syncGoogleSheetsToDatabase();
    return NextResponse.json(result, { status: result.success ? 200 : 502 });
  } catch (err: unknown) {
    return NextResponse.json(
      {
        success: false,
        error: err instanceof Error ? err.message : 'Beklenmeyen bir sunucu hatası oluştu.',
      },
      { status: 500 }
    );
  }
}
