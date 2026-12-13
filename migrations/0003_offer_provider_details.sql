-- Base table for returning-member identities (created here only if it does not exist yet).
CREATE TABLE IF NOT EXISTS offer_contacts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  reference_no TEXT NOT NULL UNIQUE,
  full_name TEXT,
  company TEXT,
  role TEXT,
  country TEXT,
  email TEXT,
  whatsapp TEXT
);

ALTER TABLE offer_contacts ADD COLUMN website TEXT;
ALTER TABLE offer_contacts ADD COLUMN website_2 TEXT;
ALTER TABLE offer_contacts ADD COLUMN capacity TEXT;

ALTER TABLE public_offers ADD COLUMN website TEXT;
ALTER TABLE public_offers ADD COLUMN website_2 TEXT;
ALTER TABLE public_offers ADD COLUMN capacity TEXT;
