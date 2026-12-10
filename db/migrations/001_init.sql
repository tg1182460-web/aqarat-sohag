-- عقارات سوهاج — التهيئة الأولى
-- قاعدة البيانات تبدأ فاضية تماماً: لا توجد أي بيانات تجريبية في هذا الملف.

CREATE TABLE IF NOT EXISTS offices (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  phone TEXT NOT NULL UNIQUE,
  logo BYTEA NULL,
  logo_mime TEXT NULL,
  phone_verified BOOLEAN NOT NULL DEFAULT FALSE,
  verification_code_hash TEXT NULL,
  verification_code TEXT NULL,
  verification_code_expires_at TIMESTAMPTZ NULL,
  used_free_trial BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS listings (
  id SERIAL PRIMARY KEY,
  office_id INTEGER NOT NULL REFERENCES offices(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  type TEXT NOT NULL CHECK (type IN ('شقة','أرض','محل','فيلا','مكتب')),
  purpose TEXT NOT NULL CHECK (purpose IN ('بيع','إيجار')),
  center TEXT NOT NULL,
  price INTEGER NOT NULL CHECK (price >= 0),
  area INTEGER NOT NULL CHECK (area > 0),
  rooms INTEGER NULL CHECK (rooms IS NULL OR rooms >= 0),
  address TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected')),
  featured BOOLEAN NOT NULL DEFAULT FALSE,
  image_urls TEXT[] NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_listings_status ON listings(status);
CREATE INDEX IF NOT EXISTS idx_listings_center ON listings(center);
CREATE INDEX IF NOT EXISTS idx_listings_office ON listings(office_id);

CREATE TABLE IF NOT EXISTS listing_images (
  id SERIAL PRIMARY KEY,
  listing_id INTEGER NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
  data BYTEA NOT NULL,
  mime TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_listing_images_listing ON listing_images(listing_id);

CREATE TABLE IF NOT EXISTS inquiries (
  id SERIAL PRIMARY KEY,
  listing_id INTEGER NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  message TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_inquiries_listing ON inquiries(listing_id);

-- طلبات الاشتراك مدمجة هنا بحالة pending؛ والموافقة تحوّلها إلى active مع تواريخ.
CREATE TABLE IF NOT EXISTS subscriptions (
  id SERIAL PRIMARY KEY,
  office_id INTEGER NOT NULL REFERENCES offices(id) ON DELETE CASCADE,
  plan TEXT NOT NULL CHECK (plan IN ('monthly','quarterly','yearly')),
  amount INTEGER NOT NULL CHECK (amount >= 0),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','active','rejected')),
  receipt BYTEA NULL,
  receipt_mime TEXT NULL,
  sender_phone TEXT NOT NULL DEFAULT '',
  note TEXT NOT NULL DEFAULT '',
  starts_at TIMESTAMPTZ NULL,
  ends_at TIMESTAMPTZ NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_subscriptions_office ON subscriptions(office_id);
CREATE INDEX IF NOT EXISTS idx_subscriptions_status ON subscriptions(status);
