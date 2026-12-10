import { query } from '@/lib/db';
import { normalizeEgyptianPhone } from '@/lib/constants';
import { jsonError } from '@/lib/rules';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));
    const listingId = Number(body.listing_id);
    const name = String(body.name || '').trim();
    const phone = normalizeEgyptianPhone(String(body.phone || ''));
    const message = String(body.message || '').trim().slice(0, 1000);
    if (!Number.isInteger(listingId)) return jsonError('الإعلان غير صحيح.');
    if (name.length < 2) return jsonError('اكتب اسمك.');
    if (!phone) return jsonError('رقم الموبايل مش صحيح. اكتب رقم مصري يبدأ بـ 01.');
    const listing = await query('SELECT id FROM listings WHERE id = $1 AND status = $2', [listingId, 'approved']);
    if (!listing.rows[0]) return jsonError('الإعلان مش موجود أو لسه قيد المراجعة.', 404);
    await query('INSERT INTO inquiries (listing_id, name, phone, message) VALUES ($1,$2,$3,$4)', [listingId, name, phone, message]);
    return Response.json({ message: 'تم إرسال طلبك بنجاح.' }, { status: 201 });
  } catch (err) {
    console.error('POST /api/inquiries', err);
    return jsonError('حصل خطأ، حاول تاني.', 500);
  }
}
