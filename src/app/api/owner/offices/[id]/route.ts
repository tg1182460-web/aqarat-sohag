import { query } from '@/lib/db';
import { requireOwnerPassword, ownerAuthResponse } from '@/lib/auth';
import { jsonError } from '@/lib/rules';

export const dynamic = 'force-dynamic';

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  if (!requireOwnerPassword(req)) return ownerAuthResponse();
  const id = Number(params.id);
  if (!Number.isInteger(id)) return jsonError('المكتب مش موجود.', 404);
  try {
    const body = await req.json().catch(() => ({}));
    if (body.action === 'verify-phone') {
      const { rowCount } = await query(
        `UPDATE offices SET phone_verified = TRUE, verification_code_hash = NULL, verification_code = NULL, verification_code_expires_at = NULL WHERE id = $1`,
        [id]);
      if (!rowCount) return jsonError('المكتب مش موجود.', 404);
      return Response.json({ message: 'تم تأكيد رقم المكتب. يقدر دلوقتي يضيف إعلان ويطلب اشتراك.' });
    }
    return jsonError('إجراء غير معروف.');
  } catch (err) {
    console.error('PATCH /api/owner/offices/[id]', err);
    return jsonError('حصل خطأ.', 500);
  }
}
