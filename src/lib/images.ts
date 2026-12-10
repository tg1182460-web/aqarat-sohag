import sharp from 'sharp';

export const MAX_IMAGE_BYTES = 6 * 1024 * 1024; // 6MB
export const MAX_IMAGE_DIMENSION = 1600;

const MAGIC: { mime: string; bytes: number[] }[] = [
  { mime: 'image/jpeg', bytes: [0xff, 0xd8, 0xff] },
  { mime: 'image/png', bytes: [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a] },
  { mime: 'image/gif', bytes: [0x47, 0x49, 0x46, 0x38] }, // GIF8
  { mime: 'image/webp', bytes: [0x52, 0x49, 0x46, 0x46] }, // RIFF....WEBP
];

/** يكشف نوع الصورة من magic bytes وليس من الامتداد أو من Content-Type المُرسل. */
export function detectImageMime(buffer: Buffer): string | null {
  for (const entry of MAGIC) {
    if (entry.bytes.every((b, i) => buffer[i] === b)) {
      if (entry.mime === 'image/webp') {
        // تحقق إضافي من توقيع WEBP في البايتات 8..11
        if (buffer[8] === 0x57 && buffer[9] === 0x45 && buffer[10] === 0x42 && buffer[11] === 0x50) return 'image/webp';
        return null;
      }
      return entry.mime;
    }
  }
  return null;
}

/**
 * يتحقق من الصورة (حجم + نوع حقيقي) ثم يصغّرها بـ sharp:
 * أقصى بُعد 1600px وجودة 80، ويعيد البيانات والمايم النهائي.
 * يرفض أي ملف ليس صورة حقيقية.
 */
export async function processUploadedImage(
  file: File,
): Promise<{ data: Buffer; mime: string }> {
  if (file.size > MAX_IMAGE_BYTES) {
    throw new Error('حجم الصورة أكبر من 6 ميجا. صغّر الصورة وحاول تاني.');
  }
  if (file.size === 0) throw new Error('ملف الصورة فاضي.');
  const raw = Buffer.from(await file.arrayBuffer());
  const detected = detectImageMime(raw);
  if (!detected) {
    throw new Error('الملف المرفوع مش صورة صالحة (JPEG أو PNG أو WebP أو GIF فقط).');
  }
  try {
    const resized = await sharp(raw)
      .rotate()
      .resize({ width: MAX_IMAGE_DIMENSION, height: MAX_IMAGE_DIMENSION, fit: 'inside', withoutEnlargement: true })
      .jpeg({ quality: 80 })
      .toBuffer();
    return { data: resized, mime: 'image/jpeg' };
  } catch {
    // GIF المتحرك مثلاً قد يفشل تحويله؛ احتفظ بالأصل إن كان صالحاً فعلاً.
    if (detected === 'image/gif') return { data: raw, mime: detected };
    throw new Error('تعذّر معالجة الصورة. جرّب صورة تانية.');
  }
}

export function isHttpImageUrl(value: string): boolean {
  try {
    const url = new URL(value.trim());
    return (url.protocol === 'https:' || url.protocol === 'http:') && /\.(jpe?g|png|webp|gif)(\?.*)?$/i.test(url.pathname);
  } catch {
    return false;
  }
}
