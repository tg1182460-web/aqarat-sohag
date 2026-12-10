import { randomInt } from 'crypto';
import { query } from '@/lib/db';
import { sha256Hex } from '@/lib/auth';
import { OWNER_WHATSAPP } from '@/lib/constants';
import { jsonError } from '@/lib/rules';

export const dynamic = 'force-dynamic';

/** طلب كود جديد: يبدّل الكود القديم ويرجع الجديد مرة واحدة للمكتب نفسه. */
export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));
    const officeId = Number(body.office_id);
    if (!Number.isInteger(officeId)) return jsonError('رقم المكتب غير صحيح.');
    const { rows } = await query<{ id: number; name: string; phone: string; phone_verified: boolean }>(
      'SELECT id, name, phone, phone_verified FROM offices WHERE id = $1', [officeId]);
    const office = rows[0];
    if (!office) return jsonError('المكتب مش موجود.', 404);
    if (office.phone_verified) return jsonError('رقم المكتب ده مؤكد بالفعل، ومش محتاج كود.');
    const code = String(randomInt(100000, 1000000));
    await query(
      `UPDATE offices SET verification_code_hash = $1, verification_code = $2, verification_code_expires_at = NOW() + INTERVAL '24 hours' WHERE id = $3`,
      [sha256Hex(code), code, office.id]);
    const text = `سلام، أنا ${office.name} من مكتب ${office.phone}، وكود تأكيد رقمي على منصة عقارات سوهاج هو: ${code}`;
    return Response.json({
      verification_code: code,
      whatsapp_link: `https://wa.me/${OWNER_WHATSAPP}?text=${encodeURIComponent(text)}`,
    });
  } catch (err) {
    console.error('POST /api/offices/request-code', err);
    return jsonError('حصل خطأ، حاول تاني.', 500);
  }
}
