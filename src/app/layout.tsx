import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'عقارات سوهاج | شقق وأراضي ومحلات بيع وإيجار',
  description: 'منصة عقارات سوهاج: شقق وأراضي ومحلات وفيلات ومكاتب للبيع والإيجار في سوهاج وطهطا وجرجا وأخميم والمراغة وباقي مراكز سوهاج.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ar" dir="rtl">
      <body className="bg-stone-50 text-stone-900 min-h-screen">
        <header className="bg-brand-700 text-white">
          <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between gap-4 flex-wrap">
            <a href="/" className="text-xl font-bold">🏠 عقارات سوهاج</a>
            <nav className="flex gap-4 text-sm">
              <a href="/" className="hover:underline">الرئيسية</a>
              <a href="/add" className="hover:underline">أضف إعلان</a>
              <a href="/plans" className="hover:underline">خطط الاشتراك</a>
              <a href="/owner" className="hover:underline">لوحة الأونر</a>
            </nav>
          </div>
        </header>
        <main className="max-w-6xl mx-auto px-4 py-6">{children}</main>
        <footer className="max-w-6xl mx-auto px-4 py-8 text-center text-sm text-stone-500">
          عقارات سوهاج — شقق وأراضي ومحلات بيع وإيجار في كل مراكز سوهاج. الدفع إنستا باي: 01155566543
        </footer>
      </body>
    </html>
  );
}
