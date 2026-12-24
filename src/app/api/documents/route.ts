import { NextRequest, NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/session';
import { getSupabaseAdmin, requiresSupabaseAdmin } from '@/lib/supabase-admin';
import { normalizePlate } from '@/lib/documents';
import { normalizePersonnel } from '@/lib/utils';
import { extractDocumentStoragePath, sanitizeStorageKey } from '@/lib/storage';
import { User } from '@/lib/types';

export const preferredRegion = 'fra1';

const BUCKET_NAME = 'driver-documents';
const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10MB
const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/pdf',
]);
const SAFE_STORAGE_PATH_REGEX = /^[A-Za-z0-9_-]+\/[A-Za-z0-9_.-]+$/;

function validateStoragePath(path: string | null): string | null {
  if (!path) return null;
  const trimmed = path.trim();
  if (!trimmed || trimmed.includes('..') || !SAFE_STORAGE_PATH_REGEX.test(trimmed)) {
    return null;
  }
  return trimmed;
}

function buildPlateIlikePattern(plateSegment: string): string {
  if (plateSegment.length <= 4) return `%${plateSegment}%`;
  return `${plateSegment.slice(0, 2)}%${plateSegment.slice(-3)}%`;
}

async function canOperatorAccessPlate(
  user: User,
  plateSegment: string
): Promise<boolean> {
  if (user.role === 'admin') return true;
  const supabase = getSupabaseAdmin();
  if (!supabase) return false;

  const normalizedUser = normalizePersonnel(user.username);
  const pattern = buildPlateIlikePattern(plateSegment);
  const { data, error } = await supabase
    .from('shipments')
    .select('personel, plaka')
    .ilike('plaka', pattern)
    .limit(500);

  if (error || !data) return false;

  for (const row of data) {
    if (normalizePersonnel(String(row.personel || '')) !== normalizedUser) continue;
    const rowSegment = sanitizeStorageKey(normalizePlate(String(row.plaka || ''))) || 'GENEL';
    if (rowSegment === plateSegment) return true;
  }

  return false;
}

export async function GET(request: NextRequest) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json(
      { error: 'Oturum doğrulanamadı. Lütfen giriş yapın.' },
      { status: 401 }
    );
  }

  const rawPath = request.nextUrl.searchParams.get('path');
  const filePath = validateStoragePath(rawPath);
  if (!filePath) {
    return NextResponse.json({ error: 'Geçersiz dosya yolu.' }, { status: 400 });
  }

  const supabase = getSupabaseAdmin();
  if (!supabase) {
    return NextResponse.json(
      { error: 'Bulut evrak depolama sunucu tarafında yapılandırılmamış.' },
      { status: 503 }
    );
  }

  const plateSegment = filePath.split('/')[0];
  if (!(await canOperatorAccessPlate(user, plateSegment))) {
    return NextResponse.json(
      { error: 'Bu evrakı görüntüleme yetkiniz yok.' },
      { status: 403 }
    );
  }

  // Redirect to a short-lived signed Supabase CDN URL instead of proxying full multi-MB files through serverless RAM
  const { data, error } = await supabase.storage
    .from(BUCKET_NAME)
    .createSignedUrl(filePath, 300);
  if (error || !data?.signedUrl) {
    return NextResponse.json(
      { error: error?.message || 'Evrak bulunamadı.' },
      { status: 404 }
    );
  }

  return NextResponse.redirect(data.signedUrl, {
    status: 302,
    headers: {
      'Cache-Control': 'private, max-age=240',
    },
  });
}

export async function POST(request: NextRequest) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json(
      { error: 'Oturum doğrulanamadı. Lütfen giriş yapın.' },
      { status: 401 }
    );
  }

  const supabase = getSupabaseAdmin();
  if (!supabase) {
    if (requiresSupabaseAdmin()) {
      return NextResponse.json(
        { error: 'Evrak yüklemek için sunucu tarafında SUPABASE_SERVICE_ROLE_KEY yapılandırılmalıdır.' },
        { status: 503 }
      );
    }
    return NextResponse.json(
      { success: false, fallback: true, error: 'Yerel geliştirme modu' },
      { status: 200 }
    );
  }

  try {
    const formData = await request.formData();
    const fileEntry = formData.get('file');
    const plateEntry = formData.get('plate');
    const shipmentIdEntry = formData.get('shipmentId');

    if (!(fileEntry instanceof File)) {
      return NextResponse.json({ error: 'Geçerli bir dosya yüklenmedi.' }, { status: 400 });
    }

    if (fileEntry.size > MAX_FILE_SIZE_BYTES) {
      return NextResponse.json(
        { error: 'Dosya boyutu en fazla 10MB olabilir.' },
        { status: 413 }
      );
    }

    const extension = fileEntry.name.split('.').pop()?.toLowerCase() || 'dat';
    const contentType =
      fileEntry.type || (extension === 'pdf' ? 'application/pdf' : 'image/jpeg');
    if (!ALLOWED_MIME_TYPES.has(contentType)) {
      return NextResponse.json(
        { error: 'Yalnızca JPG, PNG, WEBP veya PDF dosyaları yüklenebilir.' },
        { status: 400 }
      );
    }

    if (typeof shipmentIdEntry === 'string' && shipmentIdEntry.trim() && user.role !== 'admin') {
      const { data: shipment } = await supabase
        .from('shipments')
        .select('personel')
        .eq('id', shipmentIdEntry.trim())
        .maybeSingle();

      if (
        !shipment ||
        normalizePersonnel(String(shipment.personel || '')) !== normalizePersonnel(user.username)
      ) {
        return NextResponse.json(
          { error: 'Bu sevkiyata evrak yükleme yetkiniz yok.' },
          { status: 403 }
        );
      }
    }

    const rawPlate = normalizePlate(typeof plateEntry === 'string' ? plateEntry : '') || 'GENEL';
    const normPlate = sanitizeStorageKey(rawPlate) || 'GENEL';
    const cleanBaseName =
      sanitizeStorageKey(fileEntry.name.replace(/\.[^/.]+$/, '')) || 'belge';
    const safeExtension = extension.replace(/[^a-z0-9]/g, '') || 'dat';
    const fileName = `${Date.now()}_${cleanBaseName}.${safeExtension}`;
    const filePath = `${normPlate}/${fileName}`;

    const fileBuffer = Buffer.from(await fileEntry.arrayBuffer());
    const { data, error } = await supabase.storage
      .from(BUCKET_NAME)
      .upload(filePath, fileBuffer, {
        cacheControl: '31536000',
        upsert: true,
        contentType,
      });

    if (error || !data) {
      return NextResponse.json(
        { error: error?.message || 'Dosya bulut depolamaya yüklenemedi.' },
        { status: 500 }
      );
    }

    const { data: signedData } = await supabase.storage
      .from(BUCKET_NAME)
      .createSignedUrl(filePath, 600);

    return NextResponse.json({
      success: true,
      storage: 'supabase',
      path: filePath,
      url: `/api/documents?path=${encodeURIComponent(filePath)}`,
      previewUrl: signedData?.signedUrl,
      size: fileEntry.size,
      type: contentType,
    });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Evrak yüklenirken hata oluştu.' },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json(
      { error: 'Oturum doğrulanamadı. Lütfen giriş yapın.' },
      { status: 401 }
    );
  }

  const supabase = getSupabaseAdmin();
  if (!supabase) {
    return NextResponse.json(
      { error: 'Bulut evrak depolama yapılandırılmamış.' },
      { status: 503 }
    );
  }

  try {
    const body = (await request.json()) as { fileUrl?: string; path?: string };
    const candidatePath =
      body.path || (body.fileUrl ? extractDocumentStoragePath(body.fileUrl) : null);
    const filePath = validateStoragePath(candidatePath);

    if (!filePath) {
      return NextResponse.json({ error: 'Geçersiz evrak dosya yolu.' }, { status: 400 });
    }

    const plateSegment = filePath.split('/')[0];
    if (!(await canOperatorAccessPlate(user, plateSegment))) {
      return NextResponse.json(
        { error: 'Bu evrakı silme yetkiniz yok.' },
        { status: 403 }
      );
    }

    const { error } = await supabase.storage.from(BUCKET_NAME).remove([filePath]);
    if (error) {
      return NextResponse.json(
        { error: `Evrak depolamadan silinemedi: ${error.message}` },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Evrak silinirken hata oluştu.' },
      { status: 500 }
    );
  }
}
