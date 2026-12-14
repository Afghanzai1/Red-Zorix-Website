-- Delivery terms (Incoterm) and payment method shown on every published offer.
ALTER TABLE public_offers ADD COLUMN trade_terms TEXT;
ALTER TABLE public_offers ADD COLUMN payment_method TEXT;
