import { query } from '@/lib/db';
import { jsonError } from '@/lib/rules';

export const dynamic = 'force-dynamic';

export async function GET(_req: Request, { params }: { params: { id: string } }) {
  const id = Number(params.id);
  if (!Number.isInteger(id)) return jsonError('الإعلان مش موجود.', 404);
  try {
    const { rows } = await query(
      `SELECT l.*, o.name AS office_name, o.phone AS office_phone
       FROM listings l JOIN offices o ON o.id = l.office_id
       WHERE l.id = $1 AND l.status = 'approved'`, [id]);
    if (!rows[0]) return jsonError('الإعلان مش موجود أو لسه قيد المراجعة.', 404);
    const imgs = await query('SELECT id, mime FROM listing_images WHERE listing_id = $1 ORDER BY id ASC', [id]);
    return Response.json({ listing: rows[0], images: imgs.rows });
  } catch {
    return jsonError('قاعدة البيانات غير متاحة حالياً.', 500);
  }
}
