import { query } from '@/lib/db';
import { requireOwnerPassword, ownerAuthResponse } from '@/lib/auth';

export const dynamic = 'force-dynamic';

/** عرض إيصال التحويل — للأونر فقط (كلمة السر في الهيدر). */
export async function GET(req: Request, { params }: { params: { id: string } }) {
  if (!requireOwnerPassword(req)) return ownerAuthResponse();
  const id = Number(params.id);
  if (!Number.isInteger(id)) return new Response('Not found', { status: 404 });
  try {
    const { rows } = await query<{ receipt: Buffer; receipt_mime: string }>(
      'SELECT receipt, receipt_mime FROM subscriptions WHERE id = $1', [id]);
    const row = rows[0];
    if (!row?.receipt) return new Response('Not found', { status: 404 });
    return new Response(row.receipt as unknown as BodyInit, {
      headers: { 'Content-Type': row.receipt_mime || 'image/jpeg', 'Cache-Control': 'private, max-age=3600' },
    });
  } catch {
    return new Response('Database unavailable', { status: 500 });
  }
}
