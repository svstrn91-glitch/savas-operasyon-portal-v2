import { NextRequest, NextResponse } from 'next/server';
import { waitUntil } from '@vercel/functions';
import { syncGoogleSheetsToDatabase, getSheetsScriptUrl, getSyncState } from '@/lib/sheets';
import { getSessionUser } from '@/lib/session';
import { isValidWebhookSecret } from '@/lib/request-auth';

// Vercel execution duration up to 300s
export const maxDuration = 300;
export const preferredRegion = 'fra1';

const WEBHOOK_COOLDOWN_MS = 4 * 60 * 1000; // 4 minutes cooldown for automated triggers

async function getAuthType(req: NextRequest): Promise<'secret' | 'admin' | null> {
  // 1. Preferred: server-to-server webhook secret via x-webhook-secret header (or query fallback)
  const headerSecret = req.headers.get('x-webhook-secret');
  const urlSecret = req.nextUrl.searchParams.get('secret');
  if (isValidWebhookSecret(headerSecret) || isValidWebhookSecret(urlSecret)) {
    return 'secret';
  }

  // 2. Authenticated admin session (for testing from the portal UI without exposing the webhook secret)
  const user = await getSessionUser();
  if (user && user.role === 'admin') {
    return 'admin';
  }
  return null;
}

export async function GET(req: NextRequest) {
  if (!(await getAuthType(req))) {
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
  const authType = await getAuthType(req);
  if (!authType) {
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

  // Throttle automated Google Sheets webhook bursts (manual admin test clicks remain immediate)
  if (authType === 'secret') {
    const lastTs = Math.max(
      currentState.lastSyncStartTime ? Date.parse(currentState.lastSyncStartTime) || 0 : 0,
      currentState.lastSyncResult?.timestamp
        ? Date.parse(currentState.lastSyncResult.timestamp) || 0
        : 0
    );
    if (lastTs > 0 && Date.now() - lastTs < WEBHOOK_COOLDOWN_MS) {
      return NextResponse.json({
        success: true,
        status: 'throttled',
        message: 'Son 4 dakika içinde eşitleme yapıldığı için atlandı.',
        lastSyncStartTime: currentState.lastSyncStartTime,
      });
    }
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
