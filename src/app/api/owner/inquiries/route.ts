import { query } from '@/lib/db';
import { requireOwnerPassword, ownerAuthResponse } from '@/lib/auth';
import { jsonError } from '@/lib/rules';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  if (!requireOwnerPassword(req)) return ownerAuthResponse();
  try {
    const { rows } = await query(
      `SELECT i.id, i.name, i.phone, i.message, i.created_at, l.title AS listing_title
       FROM inquiries i JOIN listings l ON l.id = i.listing_id
       ORDER BY i.created_at DESC LIMIT 200`);
    return Response.json({ inquiries: rows });
  } catch (err) {
    console.error('GET /api/owner/inquiries', err);
    return jsonError('تعذّر تحميل طلبات التواصل.', 500);
  }
}
