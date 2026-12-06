import { NextResponse } from 'next/server';
import { syncGoogleSheetsToDatabase, DEFAULT_SHEETS_SCRIPT_URL } from '@/lib/sheets';
import { getSupabase, isSupabaseConfigured } from '@/lib/supabase';

// Vercel execution duration up to 300s
export const maxDuration = 300;

export async function GET() {
  let dbCount = 0;
  if (isSupabaseConfigured()) {
    const supabase = getSupabase();
    if (supabase) {
      const { count } = await supabase.from('shipments').select('id', { count: 'exact', head: true });
      dbCount = count || 0;
    }
  }

  return NextResponse.json({
    status: 'ready',
    configured: !!DEFAULT_SHEETS_SCRIPT_URL,
    supabaseConfigured: isSupabaseConfigured(),
    totalInDatabase: dbCount,
    scriptUrl: DEFAULT_SHEETS_SCRIPT_URL ? 'Configured' : 'Missing',
  });
}

export async function POST(request: Request) {
  try {
    let customUrl: string | undefined;
    try {
      const body = await request.json();
      if (body && body.scriptUrl) {
        customUrl = body.scriptUrl;
      }
    } catch {
      // Body might be empty
    }

    const result = await syncGoogleSheetsToDatabase(customUrl);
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
