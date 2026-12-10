'use client';
import { useEffect, useState } from 'react';
import { CENTERS, LISTING_TYPES } from '@/lib/constants';

type OfficeInfo = { id: number; name: string; phone: string; phone_verified: boolean };

export default function AddPage() {
  const [office, setOffice] = useState<OfficeInfo | null>(null);
  const [code, setCode] = useState<string>('');
  const [waLink, setWaLink] = useState<string>('');
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);

  // تسجيل المكتب
  const [officeName, setOfficeName] = useState('');
  const [phone, setPhone] = useState('');
  const [logo, setLogo] = useState<File | null>(null);

  // الإعلان
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [type, setType] = useState('شقة');
  const [purpose, setPurpose] = useState('بيع');
  const [center, setCenter] = useState('سوهاج');
  const [price, setPrice] = useState('');
  const [area, setArea] = useState('');
  const [rooms, setRooms] = useState('');
  const [address, setAddress] = useState('');
  const [imageUrls, setImageUrls] = useState('');
  const [files, setFiles] = useState<FileList | null>(null);

  useEffect(() => {
    try {
      const saved = sessionStorage.getItem('aqarat_office');
      if (saved) setOffice(JSON.parse(saved));
    } catch { /* تجاهل */ }
  }, []);

  function saveOffice(o: OfficeInfo) {
    setOffice(o);
    try { sessionStorage.setItem('aqarat_office', JSON.stringify(o)); } catch { /* تجاهل */ }
  }

  async function registerOffice(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setMsg('');
    try {
      const fd = new FormData();
      fd.append('name', officeName); fd.append('phone', phone);
      if (logo) fd.append('logo', logo);
      const res = await fetch('/api/offices', { method: 'POST', body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'حصل خطأ في التسجيل.');
      saveOffice(data.office);
      if (data.verification_code) {
        setCode(data.verification_code);
        setWaLink(data.whatsapp_link || '');
        setMsg('تم تسجيل المكتب. ابعت الكود اللي ظهر لك من رقم موبايلك على واتساب لرقم المنصة، والأونر هيأكد رقمك.');
      } else {
        setMsg('تم تسجيل المكتب، ورقمك مؤكد بالفعل. تقدر تضيف إعلانك دلوقتي.');
      }
    } catch (err) { setMsg(err instanceof Error ? err.message : 'حصل خطأ.'); }
    finally { setBusy(false); }
  }

  async function requestNewCode() {
    if (!office) return;
    setBusy(true); setMsg('');
    try {
      const res = await fetch('/api/offices/request-code', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ office_id: office.id }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'حصل خطأ.');
      setCode(data.verification_code);
      setWaLink(data.whatsapp_link || '');
      setMsg('تم توليد كود جديد — الكود القديم اتلغى. ابعت الكود الجديد على واتساب.');
    } catch (err) { setMsg(err instanceof Error ? err.message : 'حصل خطأ.'); }
    finally { setBusy(false); }
  }

  function logoutOffice() {
    setOffice(null); setCode(''); setWaLink('');
    try { sessionStorage.removeItem('aqarat_office'); } catch { /* تجاهل */ }
  }

  async function submitListing(e: React.FormEvent) {
    e.preventDefault();
    if (!office) { setMsg('سجّل مكتبك الأول من فوق.'); return; }
    setBusy(true); setMsg('');
    try {
      const fd = new FormData();
      fd.append('office_id', String(office.id));
      fd.append('title', title); fd.append('description', description);
      fd.append('type', type); fd.append('purpose', purpose); fd.append('center', center);
      fd.append('price', price); fd.append('area', area); fd.append('rooms', rooms); fd.append('address', address);
      fd.append('image_urls', imageUrls);
      if (files) Array.from(files).slice(0, 8).forEach((f) => fd.append('images', f));
      const res = await fetch('/api/listings', { method: 'POST', body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'حصل خطأ في إضافة الإعلان.');
      setMsg('تم استلام إعلانك وهو دلوقتي قيد المراجعة. هيظهر للعامة بعد موافقة الأونر. شكراً!');
      setTitle(''); setDescription(''); setPrice(''); setArea(''); setRooms(''); setAddress(''); setImageUrls(''); setFiles(null);
      (e.target as HTMLFormElement).reset();
    } catch (err) { setMsg(err instanceof Error ? err.message : 'حصل خطأ.'); }
    finally { setBusy(false); }
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">أضف إعلان عقار</h1>
      <p className="text-stone-600">أول مرة؟ سجّل مكتبك وأكّد رقم موبايلك، وبعدها ضيف إعلانك. الإعلان الجديد بيبدأ قيد المراجعة ومش بيظهر للعامة إلا بعد موافقة الأونر. أول إعلان لكل مكتب مجاني — والإعلان التاني يحتاج اشتراك نشط.</p>

      {!office ? (
        <form onSubmit={registerOffice} className="bg-white rounded-xl shadow p-5 space-y-3">
          <h2 className="font-bold text-lg">1) تسجيل المكتب</h2>
          <input value={officeName} onChange={(e) => setOfficeName(e.target.value)} required placeholder="اسم المكتب" className="w-full border rounded-lg px-3 py-2" />
          <input value={phone} onChange={(e) => setPhone(e.target.value)} required placeholder="رقم الموبايل (01xxxxxxxxx)" className="w-full border rounded-lg px-3 py-2" dir="ltr" />
          <label className="block text-sm">شعار المكتب (اختياري — صورة حتى 6 ميجا)
            <input type="file" accept="image/*" onChange={(e) => setLogo(e.target.files?.[0] || null)} className="w-full border rounded-lg px-3 py-2 mt-1" />
          </label>
          <button disabled={busy} className="bg-brand-600 text-white rounded-lg px-5 py-2 font-bold disabled:opacity-50">سجّل المكتب</button>
        </form>
      ) : (
        <div className="bg-white rounded-xl shadow p-5 space-y-3">
          <div className="flex justify-between items-center flex-wrap gap-2">
            <h2 className="font-bold text-lg">المكتب: {office.name} — {office.phone}</h2>
            <button onClick={logoutOffice} className="text-sm text-stone-500 underline">تسجيل مكتب تاني</button>
          </div>
          {office.phone_verified ? (
            <p className="bg-green-50 text-green-800 rounded-lg p-3">✅ رقم موبايلك مؤكد. تقدر تضيف إعلانات وتطلب اشتراك.</p>
          ) : (
            <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 space-y-3">
              <p className="font-bold">أكّد رقم موبايلك الأول</p>
              <p className="text-sm text-stone-700">ابعت الكود ده من رقم موبايلك المسجَّل ({office.phone}) على واتساب لرقم المنصة 01155566543، والأونر هيأكد رقمك من لوحته. الكود صالح 24 ساعة.</p>
              {code ? (
                <>
                  <p className="text-3xl font-bold tracking-widest text-center bg-white rounded-lg py-3 border" dir="ltr">{code}</p>
                  {waLink && <a href={waLink} target="_blank" rel="noreferrer" className="block text-center bg-green-600 text-white rounded-lg px-5 py-2 font-bold">💬 ابعت الكود على واتساب</a>}
                </>
              ) : (
                <p className="text-sm text-stone-600">الكود بيظهر مرة واحدة بعد التسجيل. لو ضاع منك، اطلب كود جديد من الزرار اللي تحت.</p>
              )}
              <button onClick={requestNewCode} disabled={busy} className="bg-white border rounded-lg px-4 py-2 font-bold disabled:opacity-50">اطلب كود جديد (بيلغي القديم)</button>
            </div>
          )}
        </div>
      )}

      <form onSubmit={submitListing} className="bg-white rounded-xl shadow p-5 space-y-3">
        <h2 className="font-bold text-lg">2) بيانات الإعلان</h2>
        <input value={title} onChange={(e) => setTitle(e.target.value)} required placeholder="عنوان الإعلان — مثال: شقة 120م للبيع في سوهاج" className="w-full border rounded-lg px-3 py-2" />
        <textarea value={description} onChange={(e) => setDescription(e.target.value)} required rows={4} placeholder="وصف الإعلان: التشطيب، الدور، الشارع، أقرب علامة…" className="w-full border rounded-lg px-3 py-2" />
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
          <select value={type} onChange={(e) => setType(e.target.value)} className="border rounded-lg px-3 py-2">
            {LISTING_TYPES.map((t) => (<option key={t} value={t}>{t}</option>))}
          </select>
          <select value={purpose} onChange={(e) => setPurpose(e.target.value)} className="border rounded-lg px-3 py-2">
            <option value="بيع">بيع</option><option value="إيجار">إيجار</option>
          </select>
          <select value={center} onChange={(e) => setCenter(e.target.value)} className="border rounded-lg px-3 py-2">
            {CENTERS.map((c) => (<option key={c} value={c}>{c}</option>))}
          </select>
          <input value={price} onChange={(e) => setPrice(e.target.value)} required type="number" min="0" placeholder="السعر (جنيه)" className="border rounded-lg px-3 py-2" />
          <input value={area} onChange={(e) => setArea(e.target.value)} required type="number" min="1" placeholder="المساحة (م²)" className="border rounded-lg px-3 py-2" />
          <input value={rooms} onChange={(e) => setRooms(e.target.value)} type="number" min="0" placeholder="عدد الغرف (للأرض والمحل سيبه فاضي)" className="border rounded-lg px-3 py-2" />
        </div>
        <input value={address} onChange={(e) => setAddress(e.target.value)} required placeholder="العنوان بالتفصيل" className="w-full border rounded-lg px-3 py-2" />
        <label className="block text-sm">صور الإعلان من جهازك — حتى 8 صور، كل صورة حتى 6 ميجا
          <input type="file" accept="image/*" multiple onChange={(e) => setFiles(e.target.files)} className="w-full border rounded-lg px-3 py-2 mt-1" />
        </label>
        <label className="block text-sm">أو الصق روابط صور (رابط في كل سطر)
          <textarea value={imageUrls} onChange={(e) => setImageUrls(e.target.value)} rows={2} placeholder="https://example.com/photo1.jpg" className="w-full border rounded-lg px-3 py-2 mt-1" dir="ltr" />
        </label>
        <button disabled={busy || !office} className="bg-brand-600 text-white rounded-lg px-5 py-2 font-bold disabled:opacity-50">
          {busy ? 'بيتبعت…' : 'ابعت الإعلان للمراجعة'}
        </button>
        {!office && <p className="text-sm text-stone-500">سجّل مكتبك الأول عشان تقدر تبعت إعلان.</p>}
      </form>

      {msg && <p className="bg-white rounded-xl shadow p-4 text-stone-800">{msg}</p>}
      <p className="text-sm text-stone-500">لو رقمك مش مؤكد لسه، السيرفر هيرفض الإعلان وهيقولك أكّد رقمك الأول. ولو استخدمت إعلانك المجاني، الإعلان التاني هيحتاج <a href="/plans" className="text-brand-700 font-bold underline">اشتراك نشط</a>.</p>
    </div>
  );
}
