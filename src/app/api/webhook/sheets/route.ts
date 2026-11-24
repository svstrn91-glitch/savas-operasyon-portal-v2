import { NextRequest, NextResponse } from 'next/server';
import { syncGoogleSheetsToDatabase, DEFAULT_SHEETS_SCRIPT_URL } from '@/lib/sheets';

// Vercel execution duration up to 60s
export const maxDuration = 60;

const DEFAULT_SECRET = 'salke2026_sync';

// Global in-flight lock to prevent concurrent sync collisions
let isSyncInProgress = false;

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

  return NextResponse.json({
    status: 'ready',
    message: 'Salke Lojistik Google Sheets Webhook servisi aktif ve çalışıyor.',
    scriptUrlConfigured: !!DEFAULT_SHEETS_SCRIPT_URL,
    isSyncInProgress,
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

  if (isSyncInProgress) {
    return NextResponse.json(
      {
        status: 'busy',
        message: 'Bir senkronizasyon işlemi zaten yürütülüyor. İstek kuyruğa alınmadı.',
      },
      { status: 429 }
    );
  }

  isSyncInProgress = true;
  const startTime = Date.now();

  try {
    let customUrl: string | undefined;
    try {
      const body = await req.json();
      if (body && typeof body.scriptUrl === 'string') {
        customUrl = body.scriptUrl;
      }
    } catch {
      // Body may be empty on simple webhook pings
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
      durationMs: result.durationMs || Date.now() - startTime,
      timestamp: result.timestamp || new Date().toISOString(),
    });
  } catch (err: any) {
    return NextResponse.json(
      {
        success: false,
        error: err?.message || 'Beklenmeyen sunucu hatası oluştu.',
      },
      { status: 500 }
    );
  } finally {
    isSyncInProgress = false;
  }
}
