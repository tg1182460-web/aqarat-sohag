import { verifyOwnerPassword, isOwnerConfigured } from '@/lib/auth';
import { jsonError } from '@/lib/rules';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const password = String(body.password || '');
  if (!isOwnerConfigured()) {
    return jsonError('كلمة سر الأونر مش مضبوطة في متغيرات البيئة (OWNER_PASSWORD_HASH).', 500);
  }
  if (!verifyOwnerPassword(password)) {
    return jsonError('كلمة السر غير صحيحة.', 401);
  }
  // لا نرجع أي توكن: المتصفح يرسل كلمة السر في هيدر كل طلب أونر، والسيرفر يتحقق منها كل مرة.
  return Response.json({ ok: true });
}
