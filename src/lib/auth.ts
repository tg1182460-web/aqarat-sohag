import { createHash, timingSafeEqual } from 'crypto';

export function sha256Hex(value: string): string {
  return createHash('sha256').update(value, 'utf8').digest('hex');
}

function safeEqualHex(a: string, b: string): boolean {
  try {
    const ba = Buffer.from(a, 'hex');
    const bb = Buffer.from(b, 'hex');
    return ba.length === bb.length && timingSafeEqual(ba, bb);
  } catch {
    return false;
  }
}

/**
 * التحقق من كلمة سر الأونر على السيرفر فقط.
 * الأولوية لـ OWNER_PASSWORD_HASH (هاش SHA-256 سداسي).
 * احتياطياً: OWNER_PASSWORD تُشفَّر وقت التشغيل وتُقارن.
 * لا تُحفظ كلمة السر ولا هاشها في أي ملف.
 */
export function verifyOwnerPassword(password: string): boolean {
  if (!password || typeof password !== 'string') return false;
  const hashEnv = (process.env.OWNER_PASSWORD_HASH || '').trim().toLowerCase();
  if (hashEnv) {
    return safeEqualHex(sha256Hex(password), hashEnv);
  }
  const plainEnv = process.env.OWNER_PASSWORD;
  if (plainEnv) {
    return safeEqualHex(sha256Hex(password), sha256Hex(plainEnv));
  }
  return false;
}

export function isOwnerConfigured(): boolean {
  return Boolean(process.env.OWNER_PASSWORD_HASH || process.env.OWNER_PASSWORD);
}

/** يقرأ كلمة السر من هيدر X-Owner-Password ويتحقق منها. يُستخدم في كل مسارات /api/owner. */
export function requireOwnerPassword(req: Request): boolean {
  const password = req.headers.get('x-owner-password') || '';
  return verifyOwnerPassword(password);
}

export function ownerAuthResponse() {
  return Response.json({ error: 'كلمة السر غير صحيحة أو غير مضبوطة.' }, { status: 401 });
}
