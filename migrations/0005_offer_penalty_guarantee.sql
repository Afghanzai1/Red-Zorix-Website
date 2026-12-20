-- Store the requested penalty guarantee amount with each public offer.
ALTER TABLE public_offers ADD COLUMN penalty_guarantee TEXT;
