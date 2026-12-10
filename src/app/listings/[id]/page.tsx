import { notFound } from 'next/navigation';
import { query } from '@/lib/db';
import { formatPrice, formatDate } from '@/lib/constants';
import InquiryForm from './InquiryForm';

export const dynamic = 'force-dynamic';

type Listing = {
  id: number; title: string; description: string; type: string; purpose: string;
  center: string; price: number; area: number; rooms: number | null; address: string;
  featured: boolean; image_urls: string[]; created_at: string;
  office_name: string; office_phone: string;
};
type Img = { id: number; mime: string };

async function getListing(id: number): Promise<{ listing: Listing; images: Img[] } | null> {
  try {
    const { rows } = await query<Listing>(
      `SELECT l.*, o.name AS office_name, o.phone AS office_phone
       FROM listings l JOIN offices o ON o.id = l.office_id
       WHERE l.id = $1 AND l.status = 'approved'`, [id]);
    if (!rows[0]) return null;
    const imgs = await query<Img>('SELECT id, mime FROM listing_images WHERE listing_id = $1 ORDER BY id ASC', [id]);
    return { listing: rows[0], images: imgs.rows };
  } catch {
    return null;
  }
}

export default async function ListingPage({ params }: { params: { id: string } }) {
  const id = Number(params.id);
  if (!Number.isInteger(id)) notFound();
  const data = await getListing(id);
  if (!data) notFound();
  const { listing, images } = data;
  const allImages = [
    ...images.map((im) => `/api/images/${im.id}`),
    ...(listing.image_urls || []),
  ];
  const waText = encodeURIComponent(`سلام، أنا مهتم بإعلان "${listing.title}" على عقارات سوهاج (${listing.center} — ${formatPrice(listing.price)}).`);
  const waLink = `https://wa.me/2${listing.office_phone}?text=${waText}`;

  return (
    <div className="space-y-6">
      <a href="/" className="text-brand-700 font-bold">← رجوع لكل الإعلانات</a>
      <div className="bg-white rounded-xl shadow overflow-hidden">
        {allImages.length ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2 p-2">
            {allImages.map((src, i) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={i} src={src} alt={`${listing.title} — صورة ${i + 1}`} className="w-full h-72 object-cover rounded-lg" />
            ))}
          </div>
        ) : (
          <div className="w-full h-64 bg-stone-200 flex items-center justify-center text-6xl">🏠</div>
        )}
        <div className="p-5">
          <div className="flex gap-2 flex-wrap mb-3">
            <span className="bg-brand-100 text-brand-700 text-xs font-bold px-2 py-1 rounded">{listing.purpose}</span>
            <span className="bg-stone-100 text-xs font-bold px-2 py-1 rounded">{listing.type}</span>
            <span className="bg-stone-100 text-xs px-2 py-1 rounded">{listing.center}</span>
            {listing.featured && <span className="bg-amber-100 text-amber-800 text-xs font-bold px-2 py-1 rounded">⭐ مميز</span>}
          </div>
          <h1 className="text-2xl font-bold">{listing.title}</h1>
          <p className="text-brand-700 font-bold text-2xl mt-2">{formatPrice(listing.price)}{listing.purpose === 'إيجار' ? ' / شهرياً' : ''}</p>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-4 text-center">
            <div className="bg-stone-50 rounded-lg p-3"><div className="text-xs text-stone-500">المساحة</div><div className="font-bold">{listing.area} م²</div></div>
            <div className="bg-stone-50 rounded-lg p-3"><div className="text-xs text-stone-500">الغرف</div><div className="font-bold">{listing.rooms ?? '—'}</div></div>
            <div className="bg-stone-50 rounded-lg p-3"><div className="text-xs text-stone-500">المركز</div><div className="font-bold">{listing.center}</div></div>
            <div className="bg-stone-50 rounded-lg p-3"><div className="text-xs text-stone-500">تاريخ النشر</div><div className="font-bold text-sm">{formatDate(listing.created_at)}</div></div>
          </div>
          {listing.address && <p className="mt-4"><span className="font-bold">العنوان: </span>{listing.address}</p>}
          {listing.description && <p className="mt-3 whitespace-pre-wrap leading-relaxed">{listing.description}</p>}
          <div className="mt-5 border-t pt-4">
            <p className="font-bold">المكتب: {listing.office_name}</p>
            <div className="flex gap-3 mt-3 flex-wrap">
              <a href={`tel:${listing.office_phone}`} className="bg-brand-600 text-white rounded-lg px-5 py-2 font-bold">📞 اتصل: {listing.office_phone}</a>
              <a href={waLink} target="_blank" rel="noreferrer" className="bg-green-600 text-white rounded-lg px-5 py-2 font-bold">💬 واتساب</a>
            </div>
          </div>
        </div>
      </div>
      <InquiryForm listingId={listing.id} />
    </div>
  );
}
