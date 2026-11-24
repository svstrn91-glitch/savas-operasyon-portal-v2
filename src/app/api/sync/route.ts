import { NextResponse } from 'next/server';
import { waitUntil } from '@vercel/functions';
import { syncGoogleSheetsToDatabase, DEFAULT_SHEETS_SCRIPT_URL, getSyncState } from '@/lib/sheets';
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

  const syncState = getSyncState();

  return NextResponse.json({
    status: 'ready',
    configured: !!DEFAULT_SHEETS_SCRIPT_URL,
    totalInDatabase: dbCount,
    scriptUrl: DEFAULT_SHEETS_SCRIPT_URL ? 'Configured' : 'Missing',
    isSyncInProgress: syncState.isSyncInProgress,
    lastSyncStartTime: syncState.lastSyncStartTime,
    lastSyncResult: syncState.lastSyncResult,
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

    const currentState = getSyncState();
    if (currentState.isSyncInProgress) {
      return NextResponse.json({
        success: true,
        status: 'busy',
        message: 'Senkronizasyon işlemi zaten arka planda devam ediyor.',
        isSyncInProgress: true,
        lastSyncStartTime: currentState.lastSyncStartTime,
      });
    }

    // 10.357 satırlık devasa veriyi arka planda zaman aşımı olmaksızın çalıştır
    waitUntil(
      (async () => {
        try {
          console.log('[Manual Sync] Arka plan senkronizasyonu başlatıldı...');
          await syncGoogleSheetsToDatabase(customUrl);
          console.log('[Manual Sync] Arka plan senkronizasyonu tamamlandı.');
        } catch (err) {
          console.error('[Manual Sync] Hata:', err);
        }
      })()
    );

    // İstemciye 50ms içinde anında 200 OK yanıt dön (504 Gateway Timeout'u tamamen önler)
    return NextResponse.json({
      success: true,
      status: 'started',
      message: 'Senkronizasyon işlemi arka planda başlatıldı.',
      isSyncInProgress: true,
      timestamp: new Date().toISOString(),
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
