

# RED ZORIX OIL TRADING LLC

Official corporate website of RED ZORIX OIL TRADING LLC, Dubai, United Arab Emirates.

**ENERGY · TRADE · PARTNERSHIP**

**OIL FOR MONEY**

## Technology
- React
- Vite
- JavaScript
- CSS
- Lucide React Icons

## Website Sections
- Company Introduction
- Oil and Petroleum Products
- Publicly published offers and a login-free offer submission form
- Commercial Services
- Business Principles
- Contact Information

## Public Offers

The public offer form requests a server-generated idempotency key from
`GET /api/public-offers/submission-key`, then submits to
`POST /api/public-offers`. The Worker validates the offer, contact information,
and optional member reference, and calculates issue and expiry dates. First-time
submitters are registered in the existing `offer_contacts` table and receive a
personal reference; returning submitters can use that reference without
re-entering their contact details.
Published Offers loads from `GET /api/public-offers`, which reads only the
separate `public_offers` D1 table and returns active published offers in pages
of 10, newest first. The legacy member form continues to use `/api/offers` and
does not publish to this listing. Public responses exclude submitter contact
and member-reference details. Offer expiry is processed by the Worker every
five minutes; expired records remain in the database but are not shown in the
active Published Offers list.

Apply the D1 migration to the local development database:

```bash
npx wrangler d1 migrations apply redzorix-db --local
```

## Development

Install dependencies:

```bash
npm install
```

Start development server:

```bash
npm run dev
```

Build for production:

```bash
npm run build
```

Run Worker API tests:

```bash
npm test
```

## Contact

Email: info@redzorix.com

Website: https://redzorix.com

Location: Dubai, United Arab Emirates

---

© RED ZORIX OIL TRADING LLC. All rights reserved.
