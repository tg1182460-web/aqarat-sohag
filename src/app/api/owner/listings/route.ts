import { query } from '@/lib/db';
import { requireOwnerPassword, ownerAuthResponse } from '@/lib/auth';
import { jsonError } from '@/lib/rules';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  if (!requireOwnerPassword(req)) return ownerAuthResponse();
  try {
    const { rows } = await query(
      `SELECT l.id, l.title, l.type, l.purpose, l.center, l.price, l.area, l.status, l.featured,
              l.created_at, o.name AS office_name, o.phone AS office_phone
       FROM listings l JOIN offices o ON o.id = l.office_id
       ORDER BY (l.status = 'pending') DESC, l.created_at DESC LIMIT 200`);
    return Response.json({ listings: rows });
  } catch (err) {
    console.error('GET /api/owner/listings', err);
    return jsonError('تعذّر تحميل الإعلانات.', 500);
  }
}
