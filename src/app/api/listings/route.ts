import { query } from '@/lib/db';
import { processUploadedImage, isHttpImageUrl } from '@/lib/images';
import { CENTERS, LISTING_TYPES } from '@/lib/constants';
import { getOfficeById, hasActiveSubscription, jsonError } from '@/lib/rules';

export const dynamic = 'force-dynamic';

export async function GET() {
  // القائمة العامة تُعرض من الصفحة الرئيسية نفسها؛ هذا المسار يرجع المعتمدة فقط.
  try {
    const { rows } = await query(
      `SELECT l.id, l.title, l.type, l.purpose, l.center, l.price, l.area, l.rooms, l.address,
              l.featured, l.image_urls, l.created_at, o.name AS office_name
       FROM listings l JOIN offices o ON o.id = l.office_id
       WHERE l.status = 'approved' ORDER BY l.featured DESC, l.created_at DESC LIMIT 100`);
    return Response.json({ listings: rows });
  } catch {
    return jsonError('قاعدة البيانات غير متاحة حالياً.', 500);
  }
}

export async function POST(req: Request) {
  try {
    const form = await req.formData();
    const officeId = Number(form.get('office_id'));
    if (!Number.isInteger(officeId)) return jsonError('سجّل مكتبك الأول قبل إضافة الإعلان.');
    const office = await getOfficeById(officeId);
    if (!office) return jsonError('المكتب مش موجود. سجّل مكتبك من الأول.');
    // قاعدة أساسية من السيرفر: المكتب غير المؤكد مرفوض.
    if (!office.phone_verified) {
      return jsonError('رقم موبايل المكتب لسه مش مؤكد. ابعت كود التأكيد على واتساب واستنى تأكيد الأونر قبل ما تضيف إعلان.', 403);
    }

    const title = String(form.get('title') || '').trim();
    const description = String(form.get('description') || '').trim();
    const type = String(form.get('type') || '');
    const purpose = String(form.get('purpose') || '');
    const center = String(form.get('center') || '');
    const price = Number(form.get('price'));
    const area = Number(form.get('area'));
    const roomsRaw = String(form.get('rooms') || '').trim();
    const rooms = roomsRaw === '' ? null : Number(roomsRaw);
    const address = String(form.get('address') || '').trim();

    if (title.length < 5) return jsonError('عنوان الإعلان قصير أوي — اكتب عنوان واضح (5 حروف على الأقل).');
    if (description.length < 10) return jsonError('اكتب وصف أوضح للإعلان (10 حروف على الأقل).');
    if (!(LISTING_TYPES as readonly string[]).includes(type)) return jsonError('نوع العقار غير صحيح.');
    if (purpose !== 'بيع' && purpose !== 'إيجار') return jsonError('الغرض لازم يكون بيع أو إيجار.');
    if (!(CENTERS as readonly string[]).includes(center)) return jsonError('المركز غير صحيح.');
    if (!Number.isFinite(price) || price < 0) return jsonError('السعر غير صحيح.');
    if (!Number.isFinite(area) || area <= 0) return jsonError('المساحة لازم تكون أكبر من صفر.');
    if (rooms !== null && (!Number.isInteger(rooms) || rooms < 0)) return jsonError('عدد الغرف غير صحيح.');
    if (!address) return jsonError('اكتب عنوان العقار.');

    // التجربة المجانية مرة واحدة فقط لكل مكتب، وبعدها لازم اشتراك نشط ساري.
    const active = await hasActiveSubscription(officeId);
    let usedTrial = false;
    if (!active) {
      if (office.used_free_trial) {
        return jsonError('خلّصت إعلانك المجاني. اشترك في واحدة من الخطط عشان تضيف إعلانات تانية.', 403);
      }
      usedTrial = true;
    }

    // روابط صور يلصقها المكتب (اختياري).
    const imageUrls = String(form.get('image_urls') || '')
      .split(/\r?\n/)
      .map((s) => s.trim())
      .filter(Boolean)
      .filter((u) => isHttpImageUrl(u))
      .slice(0, 8);

    // صور مرفوعة من الجهاز (حتى 8).
    const files = form.getAll('images').filter((f): f is File => f instanceof File && f.size > 0);
    if (files.length > 8) return jsonError('أقصى عدد صور مرفوعة 8 صور.');
    const processed: { data: Buffer; mime: string }[] = [];
    for (const file of files) {
      try { processed.push(await processUploadedImage(file)); }
      catch (e) { return jsonError(e instanceof Error ? e.message : 'صورة غير صالحة.'); }
    }

    const { rows } = await query<{ id: number }>(
      `INSERT INTO listings (office_id, title, description, type, purpose, center, price, area, rooms, address, status, image_urls)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,'pending',$11) RETURNING id`,
      [officeId, title, description, type, purpose, center, Math.round(price), Math.round(area), rooms, address, imageUrls],
    );
    const listingId = rows[0].id;
    for (const img of processed) {
      await query('INSERT INTO listing_images (listing_id, data, mime) VALUES ($1,$2,$3)', [listingId, img.data, img.mime]);
    }
    if (usedTrial) {
      await query('UPDATE offices SET used_free_trial = TRUE WHERE id = $1', [officeId]);
    }
    return Response.json({ listing_id: listingId, message: 'تم استلام الإعلان وهو قيد المراجعة.' }, { status: 201 });
  } catch (err) {
    console.error('POST /api/listings', err);
    return jsonError('حصل خطأ في إضافة الإعلان. حاول تاني.', 500);
  }
}
