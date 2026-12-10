import { query } from '@/lib/db';
import { CENTERS, LISTING_TYPES, formatPrice } from '@/lib/constants';

export const dynamic = 'force-dynamic';

type Listing = {
  id: number; title: string; description: string; type: string; purpose: string;
  center: string; price: number; area: number; rooms: number | null; address: string;
  featured: boolean; image_urls: string[]; created_at: string; office_name: string; office_phone: string;
  first_image_id: number | null;
};

async function getListings(sp: Record<string, string | string[] | undefined>): Promise<Listing[]> {
  try {
    const center = typeof sp.center === 'string' ? sp.center : '';
    const type = typeof sp.type === 'string' ? sp.type : '';
    const purpose = typeof sp.purpose === 'string' ? sp.purpose : '';
    const q = typeof sp.q === 'string' ? sp.q.trim() : '';
    const minPrice = Number(sp.minPrice) || 0;
    const maxPrice = Number(sp.maxPrice) || 0;
    const minArea = Number(sp.minArea) || 0;
    const rooms = Number(sp.rooms) || 0;
    const params: unknown[] = [];
    const conds: string[] = ["l.status = 'approved'"];
    const eq = (sql: string, v: unknown) => { params.push(v); conds.push(sql + ' $' + params.length); };
    if (center) eq('l.center =', center);
    if (type) eq('l.type =', type);
    if (purpose) eq('l.purpose =', purpose);
    if (minPrice > 0) eq('l.price >=', minPrice);
    if (maxPrice > 0) eq('l.price <=', maxPrice);
    if (minArea > 0) eq('l.area >=', minArea);
    if (rooms > 0) eq('l.rooms >=', rooms);
    if (q) {
      params.push(`%${q}%`, `%${q}%`, `%${q}%`);
      conds.push(`(l.title ILIKE $${params.length - 2} OR l.description ILIKE $${params.length - 1} OR l.address ILIKE $${params.length})`);
    }
    const sql = `SELECT l.*, o.name AS office_name, o.phone AS office_phone,
      (SELECT id FROM listing_images WHERE listing_id = l.id ORDER BY id ASC LIMIT 1) AS first_image_id
      FROM listings l JOIN offices o ON o.id = l.office_id WHERE ${conds.join(' AND ')}
      ORDER BY l.featured DESC, l.created_at DESC LIMIT 100`;
    const { rows } = await query<Listing>(sql, params);
    return rows;
  } catch {
    // بدون قاعدة بيانات مضبوطة، نعرض حالة فارغة صادقة بدل ما الصفحة تقع.
    return [];
  }
}

function cover(listing: Listing): string | null {
  if (listing.first_image_id) return `/api/images/${listing.first_image_id}`;
  if (listing.image_urls?.length) return listing.image_urls[0];
  return null;
}

export default async function Home({ searchParams }: { searchParams: Record<string, string | string[] | undefined> }) {
  const listings = await getListings(searchParams);
  const get = (k: string) => (typeof searchParams[k] === 'string' ? (searchParams[k] as string) : '');
  return (
    <div>
      <section className="bg-white rounded-xl shadow p-5 mb-6">
        <h1 className="text-2xl font-bold mb-1">دور على عقارك في سوهاج</h1>
        <p className="text-stone-600 mb-4">شقق وأراضي ومحلات وفيلات ومكاتب — بيع وإيجار — في كل مراكز سوهاج.</p>
        <form method="get" className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <input name="q" defaultValue={get('q')} placeholder="ابحث بكلمة… (مثال: شقة قريبة من الجامعة)" className="border rounded-lg px-3 py-2 col-span-2" />
          <select name="center" defaultValue={get('center')} className="border rounded-lg px-3 py-2">
            <option value="">كل المراكز</option>
            {CENTERS.map((c) => (<option key={c} value={c}>{c}</option>))}
          </select>
          <select name="type" defaultValue={get('type')} className="border rounded-lg px-3 py-2">
            <option value="">كل الأنواع</option>
            {LISTING_TYPES.map((t) => (<option key={t} value={t}>{t}</option>))}
          </select>
          <select name="purpose" defaultValue={get('purpose')} className="border rounded-lg px-3 py-2">
            <option value="">بيع أو إيجار</option>
            <option value="بيع">بيع</option>
            <option value="إيجار">إيجار</option>
          </select>
          <input name="minPrice" type="number" min="0" defaultValue={get('minPrice')} placeholder="أقل سعر (جنيه)" className="border rounded-lg px-3 py-2" />
          <input name="maxPrice" type="number" min="0" defaultValue={get('maxPrice')} placeholder="أعلى سعر (جنيه)" className="border rounded-lg px-3 py-2" />
          <input name="minArea" type="number" min="0" defaultValue={get('minArea')} placeholder="أقل مساحة (م²)" className="border rounded-lg px-3 py-2" />
          <select name="rooms" defaultValue={get('rooms')} className="border rounded-lg px-3 py-2">
            <option value="">أي عدد غرف</option>
            {[1, 2, 3, 4, 5].map((n) => (<option key={n} value={n}>{n} غرف أو أكثر</option>))}
          </select>
          <button type="submit" className="bg-brand-600 text-white rounded-lg px-4 py-2 font-bold col-span-2 md:col-span-4">ابحث</button>
        </form>
      </section>

      {listings.length === 0 ? (
        <div className="bg-white rounded-xl shadow p-10 text-center">
          <p className="text-4xl mb-3">🏠</p>
          <h2 className="text-xl font-bold mb-2">لسه مفيش إعلانات معتمدة هنا</h2>
          <p className="text-stone-600 mb-4">مفيش إعلانات مطابقة لبحثك دلوقتي. جرّب توسّع الفلاتر، أو ارجع تاني قريب — الإعلانات الجديدة بتظهر بعد مراجعة الأونر.</p>
          <a href="/add" className="inline-block bg-brand-600 text-white rounded-lg px-5 py-2 font-bold">أضف أول إعلان</a>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {listings.map((l) => {
            const img = cover(l);
            return (
              <a key={l.id} href={`/listings/${l.id}`} className="bg-white rounded-xl shadow overflow-hidden hover:shadow-lg block">
                {img ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={img} alt={l.title} className="w-full h-48 object-cover" />
                ) : (
                  <div className="w-full h-48 bg-stone-200 flex items-center justify-center text-5xl">🏠</div>
                )}
                <div className="p-4">
                  <div className="flex gap-2 mb-2">
                    <span className="bg-brand-100 text-brand-700 text-xs font-bold px-2 py-1 rounded">{l.purpose}</span>
                    <span className="bg-stone-100 text-xs font-bold px-2 py-1 rounded">{l.type}</span>
                    <span className="bg-stone-100 text-xs px-2 py-1 rounded">{l.center}</span>
                    {l.featured && <span className="bg-amber-100 text-amber-800 text-xs font-bold px-2 py-1 rounded">⭐ مميز</span>}
                  </div>
                  <h2 className="font-bold text-lg leading-snug">{l.title}</h2>
                  <p className="text-stone-600 text-sm mt-1">{l.area} م²{l.rooms != null ? ` • ${l.rooms} غرف` : ''}{l.address ? ` • ${l.address}` : ''}</p>
                  <p className="text-brand-700 font-bold text-lg mt-2">{formatPrice(l.price)}{l.purpose === 'إيجار' ? ' / شهرياً' : ''}</p>
                  <p className="text-stone-500 text-sm mt-1">المكتب: {l.office_name}</p>
                </div>
              </a>
            );
          })}
        </div>
      )}
    </div>
  );
}
