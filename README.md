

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

The public offer form submits to `POST /api/public-offers`. Published Offers
loads from `GET /api/public-offers`, which reads only the separate
`public_offers` D1 table. The legacy member form continues to use `/api/offers`
and does not publish to this listing. Public submissions use an idempotency
key, receive a permanent `RZ-` offer reference, and return 10 offers per page,
newest first. Public responses exclude submitter contact and member-reference
details. Offer expiry is processed by the Worker every five minutes; expired
records remain in the database.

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
