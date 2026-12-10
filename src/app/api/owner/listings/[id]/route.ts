import { query } from '@/lib/db';
import { requireOwnerPassword, ownerAuthResponse } from '@/lib/auth';
import { jsonError } from '@/lib/rules';

export const dynamic = 'force-dynamic';

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  if (!requireOwnerPassword(req)) return ownerAuthResponse();
  const id = Number(params.id);
  if (!Number.isInteger(id)) return jsonError('الإعلان مش موجود.', 404);
  try {
    const body = await req.json().catch(() => ({}));
    const action = String(body.action || '');
    if (action === 'approve') {
      await query("UPDATE listings SET status = 'approved' WHERE id = $1", [id]);
      return Response.json({ message: 'تمت الموافقة على الإعلان وهيظهر للعامة.' });
    }
    if (action === 'reject') {
      await query("UPDATE listings SET status = 'rejected' WHERE id = $1", [id]);
      return Response.json({ message: 'تم رفض الإعلان.' });
    }
    if (action === 'toggle-featured') {
      await query('UPDATE listings SET featured = NOT featured WHERE id = $1', [id]);
      return Response.json({ message: 'تم تغيير حالة التمييز.' });
    }
    return jsonError('إجراء غير معروف.');
  } catch (err) {
    console.error('PATCH /api/owner/listings/[id]', err);
    return jsonError('حصل خطأ.', 500);
  }
}

export async function DELETE(req: Request, { params }: { params: { id: string } }) {
  if (!requireOwnerPassword(req)) return ownerAuthResponse();
  const id = Number(params.id);
  if (!Number.isInteger(id)) return jsonError('الإعلان مش موجود.', 404);
  try {
    await query('DELETE FROM listing_images WHERE listing_id = $1', [id]);
    const { rowCount } = await query('DELETE FROM listings WHERE id = $1', [id]);
    if (!rowCount) return jsonError('الإعلان مش موجود.', 404);
    return Response.json({ message: 'تم حذف الإعلان نهائياً.' });
  } catch (err) {
    console.error('DELETE /api/owner/listings/[id]', err);
    return jsonError('حصل خطأ.', 500);
  }
}
