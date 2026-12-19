export interface UploadDocumentResult {
  url: string;
  previewUrl?: string;
  size: number;
  type: string;
  storage: 'supabase' | 'base64';
}

/**
 * Supabase Storage / S3 key standardına uygun ASCII güvenli metin üretir.
 * Türkçe karakterleri (İ, Ç, Ş, Ğ, Ü, Ö) ASCII karşılıklarına dönüştürür.
 */
export function sanitizeStorageKey(text: string): string {
  return text
    .replace(/İ/g, 'I')
    .replace(/ı/g, 'i')
    .replace(/Ş/g, 'S')
    .replace(/ş/g, 's')
    .replace(/Ğ/g, 'G')
    .replace(/ğ/g, 'g')
    .replace(/Ü/g, 'U')
    .replace(/ü/g, 'u')
    .replace(/Ö/g, 'O')
    .replace(/ö/g, 'o')
    .replace(/Ç/g, 'C')
    .replace(/ç/g, 'c')
    .replace(/[^A-Za-z0-9_-]/g, '_')
    .replace(/_+/g, '_');
}

/**
 * Hem yeni `/api/documents?path=...` hem de eski herkese açık Supabase Storage URL'lerinden
 * bucket içi dosya yolunu ayıklar.
 */
export function extractDocumentStoragePath(fileUrl: string): string | null {
  if (!fileUrl || fileUrl.startsWith('data:')) return null;

  if (fileUrl.startsWith('/api/documents')) {
    try {
      const parsed = new URL(fileUrl, 'https://local.invalid');
      const pathParam = parsed.searchParams.get('path');
      return pathParam ? decodeURIComponent(pathParam) : null;
    } catch {
      return null;
    }
  }

  const marker = '/driver-documents/';
  const idx = fileUrl.indexOf(marker);
  if (idx !== -1) {
    const raw = fileUrl.substring(idx + marker.length).split('?')[0];
    try {
      return decodeURIComponent(raw);
    } catch {
      return raw;
    }
  }

  return null;
}

/**
 * Eski herkese açık Supabase Storage URL'lerini de oturum korumalı `/api/documents`
 * uç noktasına yönlendirir.
 */
export function toSecureDocumentUrl(fileUrl: string): string {
  if (!fileUrl || fileUrl.startsWith('data:') || fileUrl.startsWith('/api/documents')) {
    return fileUrl;
  }
  const storagePath = extractDocumentStoragePath(fileUrl);
  if (storagePath) {
    return `/api/documents?path=${encodeURIComponent(storagePath)}`;
  }
  return fileUrl;
}

/**
 * Dosyayı oturum korumalı `/api/documents` API'si üzerinden özel Supabase Storage
 * `driver-documents` bucket'ına yükler.
 * Yalnızca yerel geliştirme modunda (Supabase yokken) base64 fallback kullanır.
 */
export async function uploadDriverDocument(
  file: File,
  plate: string,
  shipmentId?: string
): Promise<UploadDocumentResult> {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('plate', plate || '');
  if (shipmentId) {
    formData.append('shipmentId', shipmentId);
  }

  const res = await fetch('/api/documents', {
    method: 'POST',
    body: formData,
  });

  const data = (await res.json()) as {
    success?: boolean;
    fallback?: boolean;
    url?: string;
    previewUrl?: string;
    size?: number;
    type?: string;
    storage?: 'supabase' | 'base64';
    error?: string;
  };

  if (res.ok && data.success && data.url) {
    return {
      url: data.url,
      previewUrl: data.previewUrl,
      size: data.size ?? file.size,
      type: data.type || file.type,
      storage: 'supabase',
    };
  }

  if (res.ok && data.fallback) {
    const dataUrl = await fileToDataUrl(file);
    return {
      url: dataUrl,
      size: file.size,
      type: file.type || 'application/octet-stream',
      storage: 'base64',
    };
  }

  throw new Error(data.error || 'Evrak sunucuya yüklenemedi.');
}

export function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = (err) => reject(err);
    reader.readAsDataURL(file);
  });
}

/**
 * Özel Supabase Storage'daki bir dosyayı sunucu API'si üzerinden siler.
 */
export async function deleteDriverDocumentFromStorage(fileUrl: string): Promise<boolean> {
  const storagePath = extractDocumentStoragePath(fileUrl);
  if (!storagePath) return true; // Base64 veya yerel kayıt için storage silme gerekmez

  try {
    const res = await fetch('/api/documents', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ path: storagePath }),
    });
    return res.ok;
  } catch (err) {
    console.warn('Evrak silinirken storage hatası:', err);
    return false;
  }
}
