/**
 * Client-side image compression for product gallery uploads.
 *
 * Resizes the longest edge to at most `maxEdge` and re-encodes as WebP (or JPEG where the
 * browser cannot encode WebP, e.g. older Safari), lowering quality and then size until the
 * result fits `targetBytes`. The API rejects files over 300 KB, so this keeps uploads small
 * enough to store in PostgreSQL and load fast on field phones.
 */

export interface CompressedImage {
  blob: Blob;
  width: number;
  height: number;
  /** File extension matching blob.type, for the upload filename. */
  ext: 'webp' | 'jpg';
}

const ACCEPTED = ['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif', 'image/avif'];

export const ACCEPT_ATTR = 'image/jpeg,image/png,image/webp,image/avif';

export async function compressImage(
  file: File,
  { targetBytes = 100 * 1024, maxEdge = 1200 }: { targetBytes?: number; maxEdge?: number } = {}
): Promise<CompressedImage> {
  if (file.type && !ACCEPTED.includes(file.type)) {
    throw new Error('Please choose a JPEG, PNG or WebP image.');
  }
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new Error('This image could not be read. Try exporting it as JPEG or PNG.');
  }

  try {
    let scale = Math.min(1, maxEdge / Math.max(bitmap.width, bitmap.height));
    let best: CompressedImage | null = null;

    // Up to 4 size steps x quality steps; stop at the first result under the target.
    for (let sizeStep = 0; sizeStep < 4; sizeStep++) {
      const width = Math.max(1, Math.round(bitmap.width * scale));
      const height = Math.max(1, Math.round(bitmap.height * scale));
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Your browser cannot process images.');
      // White matte so transparent PNGs don't turn black when encoded as JPEG.
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, width, height);
      ctx.drawImage(bitmap, 0, 0, width, height);

      for (const quality of [0.86, 0.76, 0.66, 0.56, 0.46]) {
        const result = await encode(canvas, quality);
        const candidate: CompressedImage = { ...result, width, height };
        if (!best || candidate.blob.size < best.blob.size) best = candidate;
        if (candidate.blob.size <= targetBytes) return candidate;
      }
      scale *= 0.78;
    }
    if (best && best.blob.size <= 300 * 1024) return best;
    throw new Error('This image is too detailed to compress under 300 KB. Try a smaller photo.');
  } finally {
    bitmap.close();
  }
}

async function encode(canvas: HTMLCanvasElement, quality: number): Promise<{ blob: Blob; ext: 'webp' | 'jpg' }> {
  const webp = await toBlob(canvas, 'image/webp', quality);
  if (webp && webp.type === 'image/webp') return { blob: webp, ext: 'webp' };
  const jpeg = await toBlob(canvas, 'image/jpeg', quality);
  if (!jpeg) throw new Error('Image encoding failed.');
  return { blob: jpeg, ext: 'jpg' };
}

function toBlob(canvas: HTMLCanvasElement, type: string, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, type, quality));
}

export function formatBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  return `${Math.round(n / 1024)} KB`;
}
