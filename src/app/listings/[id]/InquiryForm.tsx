'use client';
import { useState } from 'react';

export default function InquiryForm({ listingId }: { listingId: number }) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [message, setMessage] = useState('');
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setStatus('');
    try {
      const res = await fetch('/api/inquiries', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ listing_id: listingId, name, phone, message }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'حصل خطأ، حاول تاني.');
      setStatus('تم إرسال طلبك بنجاح، والمكتب هيتواصل معاك قريب.');
      setName(''); setPhone(''); setMessage('');
    } catch (err) {
      setStatus(err instanceof Error ? err.message : 'حصل خطأ، حاول تاني.');
    } finally { setBusy(false); }
  }

  return (
    <form onSubmit={submit} className="bg-white rounded-xl shadow p-5 space-y-3">
      <h2 className="font-bold text-lg">اطلب تواصل بخصوص الإعلان ده</h2>
      <input value={name} onChange={(e) => setName(e.target.value)} required placeholder="اسمك" className="w-full border rounded-lg px-3 py-2" />
      <input value={phone} onChange={(e) => setPhone(e.target.value)} required placeholder="رقم موبايلك (01xxxxxxxxx)" className="w-full border rounded-lg px-3 py-2" dir="ltr" />
      <textarea value={message} onChange={(e) => setMessage(e.target.value)} placeholder="رسالتك (اختياري) — مثال: الإعلان لسه متاح؟" rows={3} className="w-full border rounded-lg px-3 py-2" />
      <button disabled={busy} className="w-full bg-brand-600 text-white rounded-lg py-2 font-bold disabled:opacity-50">
        {busy ? 'بيتبعت…' : 'ابعت طلب التواصل'}
      </button>
      {status && <p className="text-sm text-stone-700 bg-stone-100 rounded-lg p-3">{status}</p>}
    </form>
  );
}
