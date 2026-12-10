'use client';
import { useEffect, useState } from 'react';
import { PLANS, INSTAPAY_NUMBER } from '@/lib/constants';

export default function PlansPage() {
  const [plan, setPlan] = useState('monthly');
  const [phone, setPhone] = useState('');
  const [officeId, setOfficeId] = useState('');
  const [senderPhone, setSenderPhone] = useState('');
  const [note, setNote] = useState('');
  const [receipt, setReceipt] = useState<File | null>(null);
  const [msg, setMsg] = useState('');
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    try {
      const saved = sessionStorage.getItem('aqarat_office');
      if (saved) { const o = JSON.parse(saved); setOfficeId(String(o.id)); setPhone(o.phone); }
    } catch { /* تجاهل */ }
  }, []);

  async function copyNumber() {
    try { await navigator.clipboard.writeText(INSTAPAY_NUMBER); setCopied(true); setTimeout(() => setCopied(false), 2000); }
    catch { setMsg('انسخ الرقم يدوياً: ' + INSTAPAY_NUMBER); }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setMsg('');
    try {
      const fd = new FormData();
      fd.append('office_id', officeId); fd.append('plan', plan);
      fd.append('sender_phone', senderPhone); fd.append('note', note);
      if (receipt) fd.append('receipt', receipt);
      const res = await fetch('/api/subscriptions', { method: 'POST', body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'حصل خطأ.');
      setMsg('تم استلام طلب الاشتراك والإيصال. الأونر هيراجع التحويل ويفعّل اشتراكك، وهتلاقيه شغال بعد الموافقة.');
    } catch (err) { setMsg(err instanceof Error ? err.message : 'حصل خطأ.'); }
    finally { setBusy(false); }
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">خطط الاشتراك</h1>
      <p className="text-stone-600">اشترك عشان تضيف إعلانات بلا حدود طول مدة الاشتراك. أول إعلان لكل مكتب مجاني من غير اشتراك.</p>

      <div className="grid md:grid-cols-3 gap-4">
        {PLANS.map((p) => (
          <div key={p.id} className={`bg-white rounded-xl shadow p-5 border-2 ${plan === p.id ? 'border-brand-600' : 'border-transparent'}`}>
            <h2 className="font-bold text-lg">{p.label}</h2>
            <p className="text-3xl font-bold text-brand-700 my-2">{p.amount} <span className="text-base">جنيه</span></p>
            <p className="text-stone-600 text-sm">{p.desc}</p>
            <button onClick={() => setPlan(p.id)} className="mt-4 w-full bg-brand-600 text-white rounded-lg py-2 font-bold">
              {plan === p.id ? '✓ مختارة' : 'اختار الخطة دي'}
            </button>
          </div>
        ))}
      </div>

      <div className="bg-white rounded-xl shadow p-5 space-y-3">
        <h2 className="font-bold text-lg">الدفع إنستا باي</h2>
        <p>حوّل مبلغ الخطة المختارة على رقم إنستا باي ده:</p>
        <div className="flex items-center gap-3 flex-wrap">
          <span className="text-2xl font-bold tracking-wider bg-stone-100 rounded-lg px-4 py-2" dir="ltr">{INSTAPAY_NUMBER}</span>
          <button onClick={copyNumber} className="bg-stone-800 text-white rounded-lg px-4 py-2 font-bold">📋 انسخ الرقم</button>
          {copied && <span className="text-green-700 font-bold">تم النسخ ✓</span>}
        </div>
        <p className="text-sm text-stone-600">بعد التحويل، املأ النموذج اللي تحت وارفع سكرين شوت الإيصال. الأونر هيراجع التحويل ويفعّل اشتراكك من لوحته.</p>
      </div>

      <form onSubmit={submit} className="bg-white rounded-xl shadow p-5 space-y-3">
        <h2 className="font-bold text-lg">تأكيد التحويل</h2>
        <input value={officeId} onChange={(e) => setOfficeId(e.target.value)} required placeholder="رقم المكتب (ID) — بيظهر بعد تسجيل المكتب في صفحة «أضف إعلان»" className="w-full border rounded-lg px-3 py-2" dir="ltr" />
        <input value={senderPhone} onChange={(e) => setSenderPhone(e.target.value)} required placeholder="رقم الموبايل اللي حوّلت منه (01xxxxxxxxx)" className="w-full border rounded-lg px-3 py-2" dir="ltr" />
        <label className="block text-sm">سكرين شوت إيصال التحويل (صورة حتى 6 ميجا — مطلوبة)
          <input type="file" accept="image/*" required onChange={(e) => setReceipt(e.target.files?.[0] || null)} className="w-full border rounded-lg px-3 py-2 mt-1" />
        </label>
        <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} placeholder="ملحوظة (اختياري) — مثال: حوّلت الساعة كذا، أو اسم صاحب الحساب" className="w-full border rounded-lg px-3 py-2" />
        <button disabled={busy} className="bg-brand-600 text-white rounded-lg px-5 py-2 font-bold disabled:opacity-50">
          {busy ? 'بيتبعت…' : 'ابعت طلب الاشتراك'}
        </button>
        {phone && <p className="text-sm text-stone-500">مكتبك المسجَّل على الجهاز ده: {phone} — لو ده مش مكتبك، سجّل من <a href="/add" className="text-brand-700 underline font-bold">صفحة إضافة إعلان</a>.</p>}
      </form>
      {msg && <p className="bg-white rounded-xl shadow p-4">{msg}</p>}
    </div>
  );
}
