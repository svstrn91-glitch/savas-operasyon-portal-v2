import { NextRequest, NextResponse } from 'next/server';
import { waitUntil } from '@vercel/functions';
import { syncGoogleSheetsToDatabase, getSheetsScriptUrl, getSyncState } from '@/lib/sheets';
import { getSessionUser } from '@/lib/session';
import { isValidWebhookSecret } from '@/lib/request-auth';

// Vercel execution duration up to 300s
export const maxDuration = 300;
export const preferredRegion = 'fra1';

async function isAuthorized(req: NextRequest): Promise<boolean> {
  // 1. Preferred: server-to-server webhook secret via x-webhook-secret header (or query fallback)
  const headerSecret = req.headers.get('x-webhook-secret');
  const urlSecret = req.nextUrl.searchParams.get('secret');
  if (isValidWebhookSecret(headerSecret) || isValidWebhookSecret(urlSecret)) {
    return true;
  }

  // 2. Authenticated admin session (for testing from the portal UI without exposing the webhook secret)
  const user = await getSessionUser();
  return Boolean(user && user.role === 'admin');
}

export async function GET(req: NextRequest) {
  if (!(await isAuthorized(req))) {
    return NextResponse.json(
      {
        status: 'error',
        error: 'Unauthorized: Geçersiz veya eksik webhook anahtarı / yönetici oturumu.',
      },
      { status: 401 }
    );
  }

  const syncState = getSyncState();

  return NextResponse.json(
    {
      status: 'ready',
      message: 'Salke Lojistik Google Sheets Webhook servisi aktif ve çalışıyor.',
      scriptUrlConfigured: Boolean(getSheetsScriptUrl()),
      webhookSecretConfigured: Boolean(
        process.env.SHEETS_WEBHOOK_SECRET && process.env.SHEETS_WEBHOOK_SECRET.trim().length >= 16
      ),
      isSyncInProgress: syncState.isSyncInProgress,
      lastSyncStartTime: syncState.lastSyncStartTime,
      lastSyncResult: syncState.lastSyncResult,
      timestamp: new Date().toISOString(),
    },
    { headers: { 'Cache-Control': 'private, no-store' } }
  );
}

export async function POST(req: NextRequest) {
  if (!(await isAuthorized(req))) {
    return NextResponse.json(
      {
        status: 'error',
        error: 'Unauthorized: Yetkisiz erişim. Geçersiz webhook anahtarı veya yönetici oturumu.',
      },
      { status: 401 }
    );
  }

  if (!getSheetsScriptUrl()) {
    return NextResponse.json(
      {
        success: false,
        status: 'error',
        error: 'GOOGLE_SHEETS_SCRIPT_URL ortam değişkeni yapılandırılmamış.',
      },
      { status: 503 }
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

  // Always use server-configured GOOGLE_SHEETS_SCRIPT_URL (never accept arbitrary URLs from request body)
  waitUntil(
    (async () => {
      try {
        console.log('[Webhook Sync] Arka plan senkronizasyonu başlatıldı...');
        await syncGoogleSheetsToDatabase();
        console.log('[Webhook Sync] Arka plan senkronizasyonu tamamlandı.');
      } catch (err: unknown) {
        console.error('[Webhook Sync] Hata:', err);
      }
    })()
  );

  return NextResponse.json({
    success: true,
    status: 'started',
    message: 'Google Sheets senkronizasyonu arka planda başlatıldı.',
    isSyncInProgress: true,
    timestamp: new Date().toISOString(),
  });
}
