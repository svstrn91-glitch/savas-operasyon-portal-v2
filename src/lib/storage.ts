import { getSupabase } from './supabase';
import { normalizePlate } from './documents';

export interface UploadDocumentResult {
  url: string;
  size: number;
  type: string;
  storage: 'supabase' | 'base64';
}

/**
 * Dosyayı Supabase Storage 'driver-documents' bucket'ına yükler.
 * Supabase bağlı değilse veya bucket henüz hazır değilse güvenli fallback olarak Base64 döner.
 */
export async function uploadDriverDocument(
  file: File,
  plate: string
): Promise<UploadDocumentResult> {
  const normPlate = normalizePlate(plate) || 'GENEL';
  const extension = file.name.split('.').pop() || 'dat';
  const cleanBaseName = file.name
    .replace(/\.[^/.]+$/, '')
    .replace(/[^a-zA-Z0-9_-]/g, '_');
  const fileName = `${Date.now()}_${cleanBaseName}.${extension}`;
  const filePath = `${normPlate}/${fileName}`;

  try {
    const supabase = getSupabase();
    if (supabase) {
      const { data, error } = await supabase.storage
        .from('driver-documents')
        .upload(filePath, file, {
          cacheControl: '3600',
          upsert: true,
          contentType: file.type || 'application/octet-stream',
        });

      if (!error && data) {
        const { data: publicUrlData } = supabase.storage
          .from('driver-documents')
          .getPublicUrl(filePath);

        if (publicUrlData?.publicUrl) {
          return {
            url: publicUrlData.publicUrl,
            size: file.size,
            type: file.type || 'application/octet-stream',
            storage: 'supabase',
          };
        }
      } else if (error) {
        console.warn('Supabase storage upload error, falling back to base64:', error.message);
      }
    }
  } catch (err) {
    console.warn('Supabase storage exception, falling back to base64:', err);
  }

  // Fallback: Base64 dataUrl
  const dataUrl = await fileToDataUrl(file);
  return {
    url: dataUrl,
    size: file.size,
    type: file.type || 'application/octet-stream',
    storage: 'base64',
  };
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
 * Supabase Storage'daki bir dosyayı silmeye çalışır.
 */
export async function deleteDriverDocumentFromStorage(fileUrl: string): Promise<boolean> {
  if (!fileUrl || !fileUrl.includes('driver-documents')) return false;

  try {
    const supabase = getSupabase();
    if (!supabase) return false;

    // URL'den path'i ayıkla (.../driver-documents/34FRS097/1732_test.jpg -> 34FRS097/1732_test.jpg)
    const marker = '/driver-documents/';
    const idx = fileUrl.indexOf(marker);
    if (idx === -1) return false;

    const filePath = decodeURIComponent(fileUrl.substring(idx + marker.length));
    const { error } = await supabase.storage.from('driver-documents').remove([filePath]);
    return !error;
  } catch (err) {
    console.warn('Evrak silinirken storage hatası:', err);
    return false;
  }
}
