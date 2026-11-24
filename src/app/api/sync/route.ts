import { NextResponse } from 'next/server';
import { syncGoogleSheetsToDatabase, DEFAULT_SHEETS_SCRIPT_URL } from '@/lib/sheets';
import { getSupabase, isSupabaseConfigured } from '@/lib/supabase';

// Allow up to 60 seconds runtime on Vercel
export const maxDuration = 60;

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
      // Body might be empty, use default URL
    }

    const result = await syncGoogleSheetsToDatabase(customUrl);

    if (!result.success) {
      return NextResponse.json(
        {
          success: false,
          error: result.error || 'Google Sheets senkronizasyonu başarısız oldu.',
          durationMs: result.durationMs,
        },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      message: `Google Sheets'ten ${result.totalRows} sevkiyat başarıyla senkronize edildi.`,
      totalRows: result.totalRows,
      importedToSupabase: result.importedToSupabase,
      durationMs: result.durationMs,
      timestamp: result.timestamp,
    });
  } catch (err: any) {
    return NextResponse.json(
      {
        success: false,
        error: err?.message || 'Beklenmeyen bir sunucu hatası oluştu.',
      },
      { status: 500 }
    );
  }
}
