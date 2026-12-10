import { randomInt } from 'crypto';
import { query } from '@/lib/db';
import { sha256Hex } from '@/lib/auth';
import { processUploadedImage } from '@/lib/images';
import { normalizeEgyptianPhone, OWNER_WHATSAPP } from '@/lib/constants';
import { jsonError } from '@/lib/rules';

export const dynamic = 'force-dynamic';

function makeCode(): string {
  return String(randomInt(100000, 1000000));
}

function whatsappLink(code: string, name: string, phone: string): string {
  const text = `سلام، أنا ${name} من مكتب ${phone}، وكود تأكيد رقمي على منصة عقارات سوهاج هو: ${code}`;
  return `https://wa.me/${OWNER_WHATSAPP}?text=${encodeURIComponent(text)}`;
}

/**
 * تسجيل مكتب جديد (أو استرجاع مكتب مسجَّل بنفس الرقم).
 * الكود يُرجع مرة واحدة هنا فقط للمكتب نفسه — ولا يظهر في أي API عام.
 */
export async function POST(req: Request) {
  try {
    const form = await req.formData();
    const name = String(form.get('name') || '').trim();
    const phoneRaw = String(form.get('phone') || '').trim();
    const phone = normalizeEgyptianPhone(phoneRaw);
    if (name.length < 2) return jsonError('اكتب اسم المكتب صح.');
    if (!phone) return jsonError('رقم الموبايل مش صحيح. اكتب رقم مصري يبدأ بـ 01 (11 رقم).');

    let logoData: Buffer | null = null;
    let logoMime: string | null = null;
    const logo = form.get('logo');
    if (logo instanceof File && logo.size > 0) {
      const processed = await processUploadedImage(logo);
      logoData = processed.data; logoMime = processed.mime;
    }

    const existing = await query<{ id: number; name: string; phone: string; phone_verified: boolean }>(
      'SELECT id, name, phone, phone_verified FROM offices WHERE phone = $1', [phone]);
    if (existing.rows[0]) {
      const office = existing.rows[0];
      if (office.phone_verified) {
        return Response.json({ office, message: 'المكتب ده مسجَّل ورقمه مؤكد بالفعل.' });
      }
      // مكتب مسجَّل لكن مش مؤكد: ولّد كود جديد وبدّل القديم.
      const code = makeCode();
      await query(
        `UPDATE offices SET verification_code_hash = $1, verification_code = $2, verification_code_expires_at = NOW() + INTERVAL '24 hours'
         WHERE id = $3`,
        [sha256Hex(code), code, office.id]);
      return Response.json({
        office,
        verification_code: code,
        whatsapp_link: whatsappLink(code, office.name, office.phone),
        message: 'المكتب ده مسجَّل قبل كده. اتولّد لك كود جديد.',
      });
    }

    const code = makeCode();
    const { rows } = await query<{ id: number; name: string; phone: string; phone_verified: boolean }>(
      `INSERT INTO offices (name, phone, logo, logo_mime, phone_verified, verification_code_hash, verification_code, verification_code_expires_at)
       VALUES ($1, $2, $3, $4, FALSE, $5, $6, NOW() + INTERVAL '24 hours')
       RETURNING id, name, phone, phone_verified`,
      [name, phone, logoData, logoMime, sha256Hex(code), code],
    );
    const office = rows[0];
    return Response.json({
      office,
      verification_code: code,
      whatsapp_link: whatsappLink(code, office.name, office.phone),
      message: 'تم تسجيل المكتب.',
    }, { status: 201 });
  } catch (err) {
    if (err instanceof Error && err.message.includes('الصورة')) return jsonError(err.message);
    console.error('POST /api/offices', err);
    return jsonError('حصل خطأ في التسجيل. تأكد إن قاعدة البيانات شغالة وحاول تاني.', 500);
  }
}

export function GET() {
  // لا يوجد API عام يسرد المكاتب أو أكوادها — حماية لبيانات المكاتب.
  return jsonError('غير متاح.', 404);
}
