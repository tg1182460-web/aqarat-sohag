import { query } from '@/lib/db';
import { requireOwnerPassword, ownerAuthResponse } from '@/lib/auth';
import { jsonError } from '@/lib/rules';

export const dynamic = 'force-dynamic';

/**
 * قائمة المكاتب للأونر فقط — غير المؤكد أولاً، ثم الأحدث.
 * كود التحقق الحالي يظهر هنا للأونر فقط (بعد كلمة السر)، عشان يقارنه بالكود
 * اللي وصله على واتساب من رقم المكتب قبل ما يدوس «تأكيد الرقم».
 * الكود قصير الأجل (24 ساعة) ويتمسح عند التأكيد أو طلب كود جديد،
 * ولا يظهر أبداً في أي API عام.
 */
export async function GET(req: Request) {
  if (!requireOwnerPassword(req)) return ownerAuthResponse();
  try {
    const { rows } = await query(
      `SELECT id, name, phone, phone_verified, used_free_trial, created_at,
              verification_code_expires_at,
              CASE WHEN verification_code_expires_at > NOW() THEN verification_code ELSE NULL END AS verification_code,
              (verification_code_hash IS NOT NULL AND verification_code_expires_at > NOW()) AS has_active_code
       FROM offices ORDER BY phone_verified ASC, created_at DESC`);
    return Response.json({ offices: rows });
  } catch (err) {
    console.error('GET /api/owner/offices', err);
    return jsonError('تعذّر تحميل المكاتب.', 500);
  }
}
