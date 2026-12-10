import { query } from '@/lib/db';
import { requireOwnerPassword, ownerAuthResponse } from '@/lib/auth';
import { jsonError } from '@/lib/rules';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  if (!requireOwnerPassword(req)) return ownerAuthResponse();
  try {
    const { rows } = await query<{ pending_listings: string; pending_offices: string; pending_subscriptions: string; total_listings: string; total_offices: string; active_subscriptions: string; total_inquiries: string }>(`
      SELECT
        (SELECT COUNT(*) FROM listings WHERE status = 'pending') AS pending_listings,
        (SELECT COUNT(*) FROM offices WHERE phone_verified = FALSE) AS pending_offices,
        (SELECT COUNT(*) FROM subscriptions WHERE status = 'pending') AS pending_subscriptions,
        (SELECT COUNT(*) FROM listings) AS total_listings,
        (SELECT COUNT(*) FROM offices) AS total_offices,
        (SELECT COUNT(*) FROM subscriptions WHERE status = 'active' AND ends_at > NOW()) AS active_subscriptions,
        (SELECT COUNT(*) FROM inquiries) AS total_inquiries`);
    const r = rows[0];
    return Response.json({ stats: {
      pending_listings: Number(r.pending_listings), pending_offices: Number(r.pending_offices),
      pending_subscriptions: Number(r.pending_subscriptions), total_listings: Number(r.total_listings),
      total_offices: Number(r.total_offices), active_subscriptions: Number(r.active_subscriptions),
      total_inquiries: Number(r.total_inquiries),
    } });
  } catch (err) {
    console.error('GET /api/owner/stats', err);
    return jsonError('تعذّر تحميل الإحصائيات.', 500);
  }
}
