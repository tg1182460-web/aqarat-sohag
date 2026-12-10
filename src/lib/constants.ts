export const CENTERS = [
  'سوهاج', 'طهطا', 'جرجا', 'أخميم', 'المراغة', 'المنشاة',
  'دار السلام', 'ساقلتة', 'جهينة', 'البلينا', 'العسيرات', 'طما',
] as const;

export const LISTING_TYPES = ['شقة', 'أرض', 'محل', 'فيلا', 'مكتب'] as const;
export const PURPOSES = ['بيع', 'إيجار'] as const;

export const PLANS = [
  { id: 'monthly', label: 'شهري', months: 1, amount: 299, desc: 'اشتراك شهر واحد — مناسب تجرّب المنصة.' },
  { id: 'quarterly', label: '3 شهور', months: 3, amount: 749, desc: 'اشتراك 3 شهور — وفّر مقارنة بالشهري.' },
  { id: 'yearly', label: 'سنوي', months: 12, amount: 2499, desc: 'اشتراك سنة كاملة — أفضل قيمة.' },
] as const;

export type PlanId = (typeof PLANS)[number]['id'];

export function planById(id: string) {
  return PLANS.find((p) => p.id === id);
}

export const INSTAPAY_NUMBER = '01155566543';
export const OWNER_WHATSAPP = '201155566543'; // wa.me بدون +

export function formatPrice(n: number): string {
  return new Intl.NumberFormat('ar-EG').format(n) + ' جنيه';
}

export function formatDate(value: string | Date): string {
  const d = typeof value === 'string' ? new Date(value) : value;
  return new Intl.DateTimeFormat('ar-EG', { dateStyle: 'medium' }).format(d);
}

/** تطبيع رقم موبايل مصري إلى 01xxxxxxxxx (11 رقماً). يرجع null إن لم يكن صالحاً. */
export function normalizeEgyptianPhone(raw: string): string | null {
  const digits = raw.replace(/\D/g, '');
  let normalized = digits;
  if (normalized.startsWith('20') && normalized.length === 12) normalized = '0' + normalized.slice(2);
  if (normalized.startsWith('2') && normalized.length === 12) normalized = '0' + normalized.slice(1);
  if (/^01[0125]\d{8}$/.test(normalized)) return normalized;
  return null;
}

export function isNewOffice(createdAt: string | Date): boolean {
  const d = typeof createdAt === 'string' ? new Date(createdAt) : createdAt;
  return Date.now() - d.getTime() < 7 * 24 * 60 * 60 * 1000;
}
