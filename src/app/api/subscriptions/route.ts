import { query } from '@/lib/db';
import { processUploadedImage } from '@/lib/images';
import { normalizeEgyptianPhone, planById } from '@/lib/constants';
import { getOfficeById, jsonError } from '@/lib/rules';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  try {
    const form = await req.formData();
    const officeId = Number(form.get('office_id'));
    if (!Number.isInteger(officeId)) return jsonError('رقم المكتب غير صحيح. سجّل مكتبك الأول من صفحة «أضف إعلان».');
    const office = await getOfficeById(officeId);
    if (!office) return jsonError('المكتب مش موجود.');
    // قاعدة أساسية من السيرفر: المكتب غير المؤكد لا يطلب اشتراكاً.
    if (!office.phone_verified) {
      return jsonError('رقم موبايل المكتب لسه مش مؤكد. أكّد رقمك الأول قبل ما تطلب اشتراك.', 403);
    }
    const plan = planById(String(form.get('plan') || ''));
    if (!plan) return jsonError('الخطة غير صحيحة.');
    const senderPhone = normalizeEgyptianPhone(String(form.get('sender_phone') || ''));
    if (!senderPhone) return jsonError('رقم الموبايل اللي حوّلت منه مش صحيح.');
    const note = String(form.get('note') || '').trim().slice(0, 500);
    const receipt = form.get('receipt');
    if (!(receipt instanceof File) || receipt.size === 0) {
      return jsonError('ارفع سكرين شوت إيصال التحويل — صورة مطلوبة.');
    }
    let receiptData: Buffer; let receiptMime: string;
    try {
      const processed = await processUploadedImage(receipt);
      receiptData = processed.data; receiptMime = processed.mime;
    } catch (e) {
      return jsonError(e instanceof Error ? e.message : 'الإيصال مش صورة صالحة.');
    }
    const { rows } = await query<{ id: number }>(
      `INSERT INTO subscriptions (office_id, plan, amount, status, receipt, receipt_mime, sender_phone, note)
       VALUES ($1,$2,$3,'pending',$4,$5,$6,$7) RETURNING id`,
      [officeId, plan.id, plan.amount, receiptData, receiptMime, senderPhone, note],
    );
    return Response.json({ subscription_id: rows[0].id, message: 'تم استلام طلب الاشتراك.' }, { status: 201 });
  } catch (err) {
    console.error('POST /api/subscriptions', err);
    return jsonError('حصل خطأ في إرسال طلب الاشتراك. حاول تاني.', 500);
  }
}
