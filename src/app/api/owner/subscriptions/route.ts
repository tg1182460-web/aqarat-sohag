import { query } from '@/lib/db';
import { requireOwnerPassword, ownerAuthResponse } from '@/lib/auth';
import { jsonError } from '@/lib/rules';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  if (!requireOwnerPassword(req)) return ownerAuthResponse();
  try {
    const { rows } = await query(
      `SELECT s.id, s.plan, s.amount, s.status, s.sender_phone, s.note, s.starts_at, s.ends_at,
              s.created_at, (s.receipt IS NOT NULL) AS has_receipt,
              o.name AS office_name, o.phone AS office_phone
       FROM subscriptions s JOIN offices o ON o.id = s.office_id
       ORDER BY (s.status = 'pending') DESC, s.created_at DESC LIMIT 200`);
    return Response.json({ subscriptions: rows });
  } catch (err) {
    console.error('GET /api/owner/subscriptions', err);
    return jsonError('تعذّر تحميل طلبات الاشتراك.', 500);
  }
}
