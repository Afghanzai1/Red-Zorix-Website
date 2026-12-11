CREATE TABLE IF NOT EXISTS public_offers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  offer_reference TEXT GENERATED ALWAYS AS (
    'RZ-' || printf('%06d', id)
  ) STORED UNIQUE,
  submission_key TEXT NOT NULL UNIQUE,
  offer_type TEXT NOT NULL CHECK (offer_type IN ('Seller Offer', 'Buyer Request')),
  product_name TEXT NOT NULL,
  quantity TEXT NOT NULL,
  price TEXT,
  delivery_location TEXT NOT NULL,
  full_name TEXT,
  company TEXT,
  email TEXT,
  whatsapp TEXT,
  member_reference_no TEXT,
  terms_accepted INTEGER NOT NULL CHECK (terms_accepted = 1),
  expiry_days INTEGER NOT NULL CHECK (expiry_days IN (1, 3, 5, 7, 10, 15)),
  issued_at TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'PUBLISHED'
    CHECK (status IN ('PUBLISHED', 'EXPIRED'))
);

CREATE INDEX IF NOT EXISTS idx_public_offers_issued_at
  ON public_offers (issued_at DESC, id DESC);

CREATE INDEX IF NOT EXISTS idx_public_offers_expiration
  ON public_offers (status, expires_at);
