export interface CompressedImageResult {
  dataUrl: string;
  sizeBytes: number;
  width: number;
  height: number;
  mimeType: string;
}

const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_RAW_BYTES = 4 * 1024 * 1024; // 4 MB

export function validateImageFile(file: File): void {
  if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
    throw new Error('Unsupported file format. Please upload a JPEG, PNG, or WebP image.');
  }
  if (file.size > MAX_RAW_BYTES) {
    throw new Error('File exceeds 4 MB limit. Please choose a smaller image.');
  }
}

/**
 * Compresses an uploaded image client-side into WebP (max width 1200px)
 * to conserve zero-cost Supabase Storage quota (<= 350 KB target).
 */
export async function compressImageToWebP(
  file: File,
  maxWidth = 1200,
  quality = 0.8,
): Promise<CompressedImageResult> {
  validateImageFile(file);

  const readerDataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.readAsDataURL(file);
  });

  if (typeof document === 'undefined') {
    return {
      dataUrl: readerDataUrl,
      sizeBytes: file.size,
      width: 0,
      height: 0,
      mimeType: file.type,
    };
  }

  return new Promise<CompressedImageResult>((resolve) => {
    const img = new Image();
    img.onload = () => {
      const scale = img.width > maxWidth ? maxWidth / img.width : 1;
      const targetW = Math.max(1, Math.round(img.width * scale));
      const targetH = Math.max(1, Math.round(img.height * scale));
      const canvas = document.createElement('canvas');
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve({
          dataUrl: readerDataUrl,
          sizeBytes: file.size,
          width: img.width,
          height: img.height,
          mimeType: file.type,
        });
        return;
      }
      ctx.drawImage(img, 0, 0, targetW, targetH);
      const webpUrl = canvas.toDataURL('image/webp', quality);
      const approxBytes = Math.round(((webpUrl.split(',')[1]?.length ?? 0) * 3) / 4);
      resolve({
        dataUrl: webpUrl,
        sizeBytes: approxBytes,
        width: targetW,
        height: targetH,
        mimeType: 'image/webp',
      });
    };
    img.onerror = () => {
      resolve({
        dataUrl: readerDataUrl,
        sizeBytes: file.size,
        width: 0,
        height: 0,
        mimeType: file.type,
      });
    };
    img.src = readerDataUrl;
  });
}
