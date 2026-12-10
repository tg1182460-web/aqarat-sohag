'use client';
import { useCallback, useEffect, useState } from 'react';
import { formatPrice, formatDate, isNewOffice } from '@/lib/constants';

type Stats = { pending_listings: number; pending_offices: number; pending_subscriptions: number; total_listings: number; total_offices: number; active_subscriptions: number; total_inquiries: number };
type Office = { id: number; name: string; phone: string; phone_verified: boolean; verification_code: string | null; verification_code_expires_at: string | null; has_active_code: boolean; used_free_trial: boolean; created_at: string };
type Listing = { id: number; title: string; type: string; purpose: string; center: string; price: number; area: number; status: string; featured: boolean; created_at: string; office_name: string; office_phone: string };
type Sub = { id: number; plan: string; amount: number; status: string; sender_phone: string; note: string; starts_at: string | null; ends_at: string | null; created_at: string; office_name: string; office_phone: string; has_receipt: boolean };
type Inquiry = { id: number; name: string; phone: string; message: string; created_at: string; listing_title: string };

export default function OwnerPage() {
  const [password, setPassword] = useState('');
  const [unlocked, setUnlocked] = useState(false);
  const [loginMsg, setLoginMsg] = useState('');
  const [tab, setTab] = useState<'listings' | 'offices' | 'subscriptions' | 'inquiries'>('listings');
  const [stats, setStats] = useState<Stats | null>(null);
  const [offices, setOffices] = useState<Office[]>([]);
  const [listings, setListings] = useState<Listing[]>([]);
  const [subs, setSubs] = useState<Sub[]>([]);
  const [inquiries, setInquiries] = useState<Inquiry[]>([]);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const [receiptUrls, setReceiptUrls] = useState<Record<number, string>>({});

  async function showReceipt(id: number) {
    try {
      const res = await fetch(`/api/owner/subscriptions/${id}/receipt`, { headers: headers() });
      if (!res.ok) throw new Error('تعذّر عرض الإيصال.');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      setReceiptUrls((prev) => ({ ...prev, [id]: url }));
    } catch (err) { setMsg(err instanceof Error ? err.message : 'تعذّر عرض الإيصال.'); }
  }

  const headers = useCallback(() => ({ 'x-owner-password': sessionStorage.getItem('aqarat_owner_pw') || '' }), []);

  const loadAll = useCallback(async () => {
    try {
      const h = headers();
      const [s, o, l, sub, inq] = await Promise.all([
        fetch('/api/owner/stats', { headers: h }).then((r) => r.json()),
        fetch('/api/owner/offices', { headers: h }).then((r) => r.json()),
        fetch('/api/owner/listings', { headers: h }).then((r) => r.json()),
        fetch('/api/owner/subscriptions', { headers: h }).then((r) => r.json()),
        fetch('/api/owner/inquiries', { headers: h }).then((r) => r.json()),
      ]);
      if (s.error) throw new Error(s.error);
      setStats(s.stats || s); setOffices(o.offices || []); setListings(l.listings || []);
      setSubs(sub.subscriptions || []); setInquiries(inq.inquiries || []);
    } catch (err) { setMsg(err instanceof Error ? err.message : 'تعذّر تحميل البيانات.'); }
  }, [headers]);

  useEffect(() => {
    try {
      if (sessionStorage.getItem('aqarat_owner_pw')) { setUnlocked(true); loadAll(); }
    } catch { /* تجاهل */ }
  }, [loadAll]);

  async function login(e: React.FormEvent) {
    e.preventDefault(); setLoginMsg('');
    try {
      const res = await fetch('/api/owner/login', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'كلمة السر غير صحيحة.');
      sessionStorage.setItem('aqarat_owner_pw', password);
      setPassword(''); setUnlocked(true); loadAll();
    } catch (err) { setLoginMsg(err instanceof Error ? err.message : 'كلمة السر غير صحيحة.'); }
  }

  function lock() {
    try { sessionStorage.removeItem('aqarat_owner_pw'); } catch { /* تجاهل */ }
    setUnlocked(false); setPassword('');
    setStats(null); setOffices([]); setListings([]); setSubs([]); setInquiries([]);
  }

  async function act(url: string, method: string, body?: unknown) {
    setBusy(true); setMsg('');
    try {
      const res = await fetch(url, {
        method, headers: { ...headers(), 'Content-Type': 'application/json' },
        body: body ? JSON.stringify(body) : undefined,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'حصل خطأ.');
      setMsg(data.message || 'تم.');
      await loadAll();
    } catch (err) { setMsg(err instanceof Error ? err.message : 'حصل خطأ.'); }
    finally { setBusy(false); }
  }

  if (!unlocked) {
    return (
      <div className="max-w-md mx-auto bg-white rounded-xl shadow p-6 space-y-4">
        <h1 className="text-xl font-bold">🔒 لوحة الأونر</h1>
        <p className="text-stone-600 text-sm">اللوحة دي مقفولة بكلمة سر. اكتب كلمة السر عشان تفتحها — ومفيش أي بيانات بتظهر قبل فتح القفل.</p>
        <form onSubmit={login} className="space-y-3">
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required placeholder="كلمة سر الأونر" className="w-full border rounded-lg px-3 py-2" autoComplete="current-password" />
          <button className="w-full bg-brand-600 text-white rounded-lg py-2 font-bold">افتح اللوحة</button>
        </form>
        {loginMsg && <p className="text-red-700 bg-red-50 rounded-lg p-3 text-sm">{loginMsg}</p>}
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex justify-between items-center flex-wrap gap-2">
        <h1 className="text-2xl font-bold">لوحة الأونر</h1>
        <div className="flex gap-2">
          <button onClick={loadAll} className="bg-white border rounded-lg px-4 py-2 font-bold">↻ تحديث</button>
          <button onClick={lock} className="bg-stone-800 text-white rounded-lg px-4 py-2 font-bold">🔒 اقفل اللوحة</button>
        </div>
      </div>

      {stats && (
        <>
          {(stats.pending_offices > 0 || stats.pending_listings > 0 || stats.pending_subscriptions > 0) && (
            <div className="bg-amber-50 border border-amber-300 rounded-xl p-4 font-bold">
              ⚠️ مستني مراجعتك: {stats.pending_offices} مكتب مستني تأكيد الرقم • {stats.pending_listings} إعلان مستني موافقة • {stats.pending_subscriptions} طلب اشتراك مستني مراجعة
            </div>
          )}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <div className="bg-white rounded-xl shadow p-4 text-center"><div className="text-2xl font-bold">{stats.total_listings}</div><div className="text-sm text-stone-500">إجمالي الإعلانات</div></div>
            <div className="bg-white rounded-xl shadow p-4 text-center"><div className="text-2xl font-bold">{stats.total_offices}</div><div className="text-sm text-stone-500">إجمالي المكاتب</div></div>
            <div className="bg-white rounded-xl shadow p-4 text-center"><div className="text-2xl font-bold">{stats.active_subscriptions}</div><div className="text-sm text-stone-500">اشتراكات نشطة</div></div>
            <div className="bg-white rounded-xl shadow p-4 text-center"><div className="text-2xl font-bold">{stats.total_inquiries}</div><div className="text-sm text-stone-500">طلبات تواصل</div></div>
          </div>
        </>
      )}

      <div className="flex gap-2 flex-wrap">
        {([['listings', 'الإعلانات'], ['offices', 'المكاتب'], ['subscriptions', 'طلبات الاشتراك'], ['inquiries', 'طلبات التواصل']] as const).map(([k, label]) => (
          <button key={k} onClick={() => setTab(k)} className={`rounded-lg px-4 py-2 font-bold ${tab === k ? 'bg-brand-600 text-white' : 'bg-white border'}`}>{label}</button>
        ))}
      </div>
      {msg && <p className="bg-white rounded-xl shadow p-3">{msg}</p>}

      {tab === 'listings' && (
        <div className="space-y-3">
          {listings.length === 0 && <p className="bg-white rounded-xl shadow p-5 text-center text-stone-600">مفيش إعلانات لسه.</p>}
          {listings.map((l) => (
            <div key={l.id} className="bg-white rounded-xl shadow p-4 flex flex-wrap justify-between gap-3 items-center">
              <div>
                <p className="font-bold">{l.title} {l.featured && <span className="text-amber-600">⭐ مميز</span>}</p>
                <p className="text-sm text-stone-600">{l.type} • {l.purpose} • {l.center} • {l.area} م² • {formatPrice(l.price)} • {l.office_name} ({l.office_phone}) • {formatDate(l.created_at)}</p>
                <p className="text-sm font-bold">الحالة: {l.status === 'pending' ? 'قيد المراجعة' : l.status === 'approved' ? 'معتمد' : 'مرفوض'}</p>
              </div>
              <div className="flex gap-2 flex-wrap">
                <a href={`/listings/${l.id}`} target="_blank" rel="noreferrer" className="bg-stone-100 rounded-lg px-3 py-2 text-sm font-bold">عرض</a>
                <button disabled={busy} onClick={() => act(`/api/owner/listings/${l.id}`, 'PATCH', { action: 'approve' })} className="bg-green-600 text-white rounded-lg px-3 py-2 text-sm font-bold">موافقة</button>
                <button disabled={busy} onClick={() => act(`/api/owner/listings/${l.id}`, 'PATCH', { action: 'reject' })} className="bg-red-600 text-white rounded-lg px-3 py-2 text-sm font-bold">رفض</button>
                <button disabled={busy} onClick={() => act(`/api/owner/listings/${l.id}`, 'PATCH', { action: 'toggle-featured' })} className="bg-amber-500 text-white rounded-lg px-3 py-2 text-sm font-bold">{l.featured ? 'إلغاء التمييز' : 'تمييز'}</button>
                <button disabled={busy} onClick={() => { if (confirm('متأكد تحذف الإعلان ده نهائياً؟')) act(`/api/owner/listings/${l.id}`, 'DELETE'); }} className="bg-stone-800 text-white rounded-lg px-3 py-2 text-sm font-bold">حذف</button>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'offices' && (
        <div className="space-y-3">
          <p className="text-sm text-stone-600 bg-white rounded-lg p-3">المكاتب غير المؤكدة بتظهر الأول مع كود التحقق الحالي. قارن الكود اللي وصلك على واتساب من رقم المكتب بالكود الظاهر هنا، ولو مطابق دوس «تأكيد الرقم». الكود صالح 24 ساعة بس ويتمسح عند التأكيد أو طلب كود جديد. علامة «جديد» للمكاتب المسجلة في آخر 7 أيام.</p>
          {offices.length === 0 && <p className="bg-white rounded-xl shadow p-5 text-center text-stone-600">مفيش مكاتب مسجلة لسه.</p>}
          {offices.map((o) => (
            <div key={o.id} className="bg-white rounded-xl shadow p-4 flex flex-wrap justify-between gap-3 items-center">
              <div>
                <p className="font-bold">{o.name} {isNewOffice(o.created_at) && <span className="bg-green-100 text-green-800 text-xs px-2 py-1 rounded font-bold">جديد</span>}</p>
                <p className="text-sm text-stone-600">{o.phone} • مسجَّل {formatDate(o.created_at)} • التجربة المجانية: {o.used_free_trial ? 'مستخدمة' : 'لسه متاحة'}</p>
                <p className="text-sm font-bold">الرقم: {o.phone_verified ? '✅ مؤكد' : '⏳ مستني تأكيد'}</p>
                {!o.phone_verified && <p className="text-sm text-stone-600">كود التحقق الحالي: {o.verification_code ? <b className="text-lg tracking-widest text-stone-900">{o.verification_code}</b> : 'مفيش كود صالح حالياً (منتهي أو مش متولّد)'} {o.verification_code_expires_at ? `(صالح لحد ${formatDate(o.verification_code_expires_at)})` : ''}</p>}
              </div>
              {!o.phone_verified && (
                <button disabled={busy} onClick={() => act(`/api/owner/offices/${o.id}`, 'PATCH', { action: 'verify-phone' })} className="bg-green-600 text-white rounded-lg px-4 py-2 font-bold">✓ تأكيد الرقم</button>
              )}
            </div>
          ))}
        </div>
      )}

      {tab === 'subscriptions' && (
        <div className="space-y-3">
          {subs.length === 0 && <p className="bg-white rounded-xl shadow p-5 text-center text-stone-600">مفيش طلبات اشتراك لسه.</p>}
          {subs.map((s) => (
            <div key={s.id} className="bg-white rounded-xl shadow p-4 space-y-2">
              <p className="font-bold">{s.office_name} ({s.office_phone}) — خطة {s.plan === 'monthly' ? 'شهري' : s.plan === 'quarterly' ? '3 شهور' : 'سنوي'} — {formatPrice(s.amount)}</p>
              <p className="text-sm text-stone-600">المُحوِّل: {s.sender_phone} • الحالة: {s.status === 'pending' ? 'مستني مراجعة' : s.status === 'active' ? `نشط لحد ${s.ends_at ? formatDate(s.ends_at) : '—'}` : 'مرفوض'} • {formatDate(s.created_at)}</p>
              {s.note && <p className="text-sm">ملحوظة: {s.note}</p>}
              {s.has_receipt && (
                receiptUrls[s.id] ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={receiptUrls[s.id]} alt="إيصال التحويل" className="max-w-sm w-full rounded-lg border" />
                ) : (
                  <button onClick={() => showReceipt(s.id)} className="bg-white border rounded-lg px-4 py-2 font-bold text-sm">🧾 عرض إيصال التحويل</button>
                )
              )}
              {s.status === 'pending' && (
                <div className="flex gap-2">
                  <button disabled={busy} onClick={() => act(`/api/owner/subscriptions/${s.id}`, 'PATCH', { action: 'approve' })} className="bg-green-600 text-white rounded-lg px-4 py-2 font-bold">موافقة وتفعيل</button>
                  <button disabled={busy} onClick={() => act(`/api/owner/subscriptions/${s.id}`, 'PATCH', { action: 'reject' })} className="bg-red-600 text-white rounded-lg px-4 py-2 font-bold">رفض</button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {tab === 'inquiries' && (
        <div className="space-y-3">
          {inquiries.length === 0 && <p className="bg-white rounded-xl shadow p-5 text-center text-stone-600">مفيش طلبات تواصل لسه.</p>}
          {inquiries.map((q) => (
            <div key={q.id} className="bg-white rounded-xl shadow p-4">
              <p className="font-bold">{q.name} — {q.phone}</p>
              <p className="text-sm text-stone-600">على إعلان: {q.listing_title} • {formatDate(q.created_at)}</p>
              {q.message && <p className="mt-1">{q.message}</p>}
              <a href={`https://wa.me/2${q.phone}`} target="_blank" rel="noreferrer" className="text-green-700 font-bold text-sm underline">رد على واتساب</a>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
