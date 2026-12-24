export interface ImageCompressionOptions {
  /** En uzun kenar için üst sınır (px). A4 / ehliyet / fatura yazıları net kalır, küçük görseller büyütülmez. */
  maxDimension?: number;
  /** JPEG kalite değeri (0-1 arası). 0.88 görsel olarak kayıpsıza yakın keskinlik sunar. */
  quality?: number;
  /** Bu boyutun (byte) altındaki dosyalar tekrar sıkıştırılmaz, orijinal korunur. */
  minBytesToCompress?: number;
  /** En az bu oranda küçülme sağlanmazsa orijinal dosya korunur. */
  minSavingsRatio?: number;
}

export interface ImageCompressionResult {
  file: File;
  originalSize: number;
  compressedSize: number;
  wasCompressed: boolean;
  savingsPercent: number;
}

const SUPPORTED_IMAGE_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
]);

const DEFAULT_MAX_DIMENSION = 2400;
const DEFAULT_QUALITY = 0.88;
const DEFAULT_MIN_BYTES = 350 * 1024;
const DEFAULT_MIN_SAVINGS_RATIO = 0.15;

function toJpegFileName(originalName: string): string {
  const withoutExt = originalName.replace(/\.[^/.]+$/, '');
  return `${withoutExt || originalName}.jpg`;
}

function loadHtmlImage(file: File): Promise<{ img: HTMLImageElement; cleanup: () => void }> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      resolve({
        img,
        cleanup: () => URL.revokeObjectURL(objectUrl),
      });
    };
    img.onerror = (err) => {
      URL.revokeObjectURL(objectUrl);
      reject(err);
    };
    img.src = objectUrl;
  });
}

function canvasToJpegBlob(canvas: HTMLCanvasElement, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), 'image/jpeg', quality);
  });
}

/**
 * Evrak fotoğraflarını (ehliyet, ruhsat, fatura) yazı netliğini ve okunabilirliği bozmadan
 * yükleme öncesinde tarayıcıda HD kalitede optimize eder.
 * PDF'ler ve küçük/zaten optimize edilmiş dosyalar olduğu gibi bırakılır.
 */
export async function compressDocumentImage(
  file: File,
  options?: ImageCompressionOptions
): Promise<ImageCompressionResult> {
  const untouched: ImageCompressionResult = {
    file,
    originalSize: file.size,
    compressedSize: file.size,
    wasCompressed: false,
    savingsPercent: 0,
  };

  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return untouched;
  }

  if (!SUPPORTED_IMAGE_TYPES.has(file.type)) {
    return untouched;
  }

  const maxDimension = options?.maxDimension ?? DEFAULT_MAX_DIMENSION;
  const quality = options?.quality ?? DEFAULT_QUALITY;
  const minBytesToCompress = options?.minBytesToCompress ?? DEFAULT_MIN_BYTES;
  const minSavingsRatio = options?.minSavingsRatio ?? DEFAULT_MIN_SAVINGS_RATIO;

  if (file.size <= minBytesToCompress) {
    return untouched;
  }

  let bitmap: ImageBitmap | null = null;
  let cleanupHtmlImage: (() => void) | null = null;

  try {
    let source: CanvasImageSource;
    let width: number;
    let height: number;

    if (typeof createImageBitmap === 'function') {
      try {
        bitmap = await createImageBitmap(file);
        source = bitmap;
        width = bitmap.width;
        height = bitmap.height;
      } catch {
        const loaded = await loadHtmlImage(file);
        cleanupHtmlImage = loaded.cleanup;
        source = loaded.img;
        width = loaded.img.naturalWidth;
        height = loaded.img.naturalHeight;
      }
    } else {
      const loaded = await loadHtmlImage(file);
      cleanupHtmlImage = loaded.cleanup;
      source = loaded.img;
      width = loaded.img.naturalWidth;
      height = loaded.img.naturalHeight;
    }

    if (!width || !height) {
      return untouched;
    }

    const longestEdge = Math.max(width, height);
    const scale = longestEdge > maxDimension ? maxDimension / longestEdge : 1;
    const targetWidth = Math.max(1, Math.round(width * scale));
    const targetHeight = Math.max(1, Math.round(height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetWidth;
    canvas.height = targetHeight;

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return untouched;
    }

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    // Şeffaf PNG arka planlarının siyaha dönmesini engelle
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, targetWidth, targetHeight);
    ctx.drawImage(source, 0, 0, targetWidth, targetHeight);

    const blob = await canvasToJpegBlob(canvas, quality);
    if (!blob || blob.size >= file.size * (1 - minSavingsRatio)) {
      return untouched;
    }

    const optimizedFile = new File([blob], toJpegFileName(file.name), {
      type: 'image/jpeg',
      lastModified: file.lastModified,
    });

    const savingsPercent = Math.min(
      99,
      Math.max(1, Math.round((1 - optimizedFile.size / file.size) * 100))
    );

    return {
      file: optimizedFile,
      originalSize: file.size,
      compressedSize: optimizedFile.size,
      wasCompressed: true,
      savingsPercent,
    };
  } catch (err) {
    console.warn('Görsel optimizasyonu atlandı, orijinal dosya kullanılacak:', err);
    return untouched;
  } finally {
    if (bitmap) {
      bitmap.close();
    }
    if (cleanupHtmlImage) {
      cleanupHtmlImage();
    }
  }
}
