import { NextRequest, NextResponse } from 'next/server';
import { waitUntil } from '@vercel/functions';
import { syncGoogleSheetsToDatabase, DEFAULT_SHEETS_SCRIPT_URL, getSyncState } from '@/lib/sheets';

// Vercel execution duration up to 300s
export const maxDuration = 300;

const DEFAULT_SECRET = 'salke2026_sync';

function isAuthorized(req: NextRequest): boolean {
  const configuredSecret = process.env.SHEETS_WEBHOOK_SECRET || DEFAULT_SECRET;
  const urlSecret = req.nextUrl.searchParams.get('secret');
  const headerSecret = req.headers.get('x-webhook-secret');
  return urlSecret === configuredSecret || headerSecret === configuredSecret;
}

export async function GET(req: NextRequest) {
  if (!isAuthorized(req)) {
    return NextResponse.json(
      {
        status: 'error',
        error: 'Unauthorized: Geçersiz veya eksik gizli anahtar. Lütfen ?secret=... parametresini kontrol edin.',
      },
      { status: 401 }
    );
  }

  const syncState = getSyncState();

  return NextResponse.json({
    status: 'ready',
    message: 'Salke Lojistik Google Sheets Webhook servisi aktif ve çalışıyor.',
    scriptUrlConfigured: !!DEFAULT_SHEETS_SCRIPT_URL,
    isSyncInProgress: syncState.isSyncInProgress,
    lastSyncStartTime: syncState.lastSyncStartTime,
    lastSyncResult: syncState.lastSyncResult,
    timestamp: new Date().toISOString(),
  });
}

export async function POST(req: NextRequest) {
  if (!isAuthorized(req)) {
    return NextResponse.json(
      {
        status: 'error',
        error: 'Unauthorized: Yetkisiz erişim. Geçersiz webhook anahtarı.',
      },
      { status: 401 }
    );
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

  let customUrl: string | undefined;
  try {
    const body = await req.json();
    if (body && typeof body.scriptUrl === 'string') {
      customUrl = body.scriptUrl;
    }
  } catch {
    // Body may be empty on simple webhook triggers
  }

  // 10.357 satırlık veriyi zaman aşımı olmaksızın Vercel Fluid Compute arka planında çalıştır
  waitUntil(
    (async () => {
      try {
        console.log('[Webhook Sync] Arka plan senkronizasyonu başlatıldı...');
        await syncGoogleSheetsToDatabase(customUrl);
        console.log('[Webhook Sync] Arka plan senkronizasyonu tamamlandı.');
      } catch (err: any) {
        console.error('[Webhook Sync] Hata:', err);
      }
    })()
  );

  // Google Sheets ve İstemciye 50ms içinde anında 200 OK yanıt dön (Zaman aşımı / 504 riskini sıfırlar)
  return NextResponse.json({
    success: true,
    status: 'started',
    message: 'Google Sheets senkronizasyonu arka planda başlatıldı.',
    isSyncInProgress: true,
    timestamp: new Date().toISOString(),
  });
}
