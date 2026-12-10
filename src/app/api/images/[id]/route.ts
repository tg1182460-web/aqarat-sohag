import { query } from '@/lib/db';

export const dynamic = 'force-dynamic';

/** يعرض صورة مخزنة كـ BYTEA في Postgres. الصور المعتمدة فقط هي التي تُعرض علناً. */
export async function GET(_req: Request, { params }: { params: { id: string } }) {
  const id = Number(params.id);
  if (!Number.isInteger(id)) return new Response('Not found', { status: 404 });
  try {
    const { rows } = await query<{ data: Buffer; mime: string }>(
      `SELECT li.data, li.mime FROM listing_images li
       JOIN listings l ON l.id = li.listing_id
       WHERE li.id = $1 AND l.status = 'approved'`, [id]);
    const img = rows[0];
    if (!img) return new Response('Not found', { status: 404 });
    return new Response(img.data as unknown as BodyInit, {
      headers: {
        'Content-Type': img.mime || 'image/jpeg',
        'Cache-Control': 'public, max-age=86400',
      },
    });
  } catch {
    return new Response('Database unavailable', { status: 500 });
  }
}
