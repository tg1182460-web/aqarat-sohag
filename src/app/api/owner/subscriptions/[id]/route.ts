import { query } from '@/lib/db';
import { requireOwnerPassword, ownerAuthResponse } from '@/lib/auth';
import { planById } from '@/lib/constants';
import { jsonError } from '@/lib/rules';

export const dynamic = 'force-dynamic';

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  if (!requireOwnerPassword(req)) return ownerAuthResponse();
  const id = Number(params.id);
  if (!Number.isInteger(id)) return jsonError('الطلب مش موجود.', 404);
  try {
    const body = await req.json().catch(() => ({}));
    const action = String(body.action || '');
    if (action === 'approve') {
      const { rows } = await query<{ plan: string }>('SELECT plan FROM subscriptions WHERE id = $1 AND status = $2', [id, 'pending']);
      if (!rows[0]) return jsonError('الطلب مش موجود أو مش مستني مراجعة.', 404);
      const plan = planById(rows[0].plan);
      if (!plan) return jsonError('الخطة غير صحيحة.');
      await query(
        `UPDATE subscriptions SET status = 'active', starts_at = NOW(),
         ends_at = NOW() + ($1 || ' months')::interval WHERE id = $2`,
        [String(plan.months), id]);
      return Response.json({ message: `تم تفعيل الاشتراك (${plan.label}) — ساري لمدة ${plan.months} شهر.` });
    }
    if (action === 'reject') {
      const { rowCount } = await query("UPDATE subscriptions SET status = 'rejected' WHERE id = $1 AND status = 'pending'", [id]);
      if (!rowCount) return jsonError('الطلب مش موجود أو مش مستني مراجعة.', 404);
      return Response.json({ message: 'تم رفض طلب الاشتراك.' });
    }
    return jsonError('إجراء غير معروف.');
  } catch (err) {
    console.error('PATCH /api/owner/subscriptions/[id]', err);
    return jsonError('حصل خطأ.', 500);
  }
}
