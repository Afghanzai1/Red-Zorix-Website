import test from 'node:test'
import assert from 'node:assert/strict'
import worker from '../worker/index.js'

function createDatabase() {
  const offers = []
  const contacts = [{
    id: 1,
    reference_no: 'MEMBER-REF-001',
    full_name: 'Existing Member',
    company: 'Member Company',
    role: 'Buyer',
    country: 'UAE',
    email: 'member@example.com',
    whatsapp: '+971501234567'
  }]

  return {
    offers,
    contacts,
    prepare(query) {
      let values = []

      return {
        bind(...boundValues) {
          values = boundValues
          return this
        },
        async first() {
          if (query.includes('FROM offer_contacts')) {
            assert.match(query, /reference_no = \?/)
            return contacts.find(contact => contact.reference_no === values[0]) || null
          }

          if (query.includes('WHERE submission_key = ?')) {
            return offers.find(offer => offer.submission_key === values[0]) || null
          }

          if (query.includes('member_reference_no = ?')) {
            const since = values[1]
            return {
              total: offers.filter(
                offer => offer.member_reference_no === values[0] && offer.issued_at >= since
              ).length
            }
          }

          if (query.includes('COUNT(*) AS total')) {
            return {
              total: offers.filter(offer => offer.status === 'PUBLISHED').length
            }
          }

          throw new Error(`Unexpected first() query: ${query}`)
        },
        async run() {
          if (query.includes('INSERT INTO offer_contacts')) {
            const [
              reference_no,
              full_name,
              company,
              role,
              country,
              email,
              whatsapp,
              website,
              website_2,
              capacity
            ] = values

            if (contacts.some(contact => contact.reference_no === reference_no)) {
              return { meta: { changes: 0 } }
            }

            const contact = {
              id: contacts.length + 1,
              reference_no,
              full_name,
              company,
              role,
              country,
              email,
              whatsapp,
              website,
              website_2,
              capacity
            }
            contacts.push(contact)
            return {
              meta: {
                changes: 1,
                last_row_id: contact.id
              }
            }
          }

          if (query.includes('DELETE FROM offer_contacts')) {
            const [id, reference_no] = values
            const hasOffer = offers.some(
              offer => offer.member_reference_no === reference_no
            )
            const index = contacts.findIndex(contact => contact.id === id)

            if (!hasOffer && index >= 0) contacts.splice(index, 1)
            return { meta: { changes: !hasOffer && index >= 0 ? 1 : 0 } }
          }

          if (query.includes('UPDATE public_offers')) {
            const now = values[0]
            let changes = 0

            for (const offer of offers) {
              if (offer.status === 'PUBLISHED' && offer.expires_at <= now) {
                offer.status = 'EXPIRED'
                changes += 1
              }
            }

            return { meta: { changes } }
          }

          assert.match(query, /INSERT INTO public_offers/)
          assert.match(query, /ON CONFLICT \(submission_key\) DO NOTHING/)

          const [
            submission_key,
            offer_type,
            product_name,
            quantity,
            price,
            delivery_location,
            trade_terms,
            payment_method,
            full_name,
            company,
            website,
            website_2,
            capacity,
            email,
            whatsapp,
            member_reference_no,
            expiry_days,
            issued_at,
            expires_at
          ] = values

          const existing = offers.find(
            offer => offer.submission_key === submission_key
          )

          if (existing) {
            return { meta: { changes: 0, last_row_id: existing.id } }
          }

          const id = offers.length + 1
          const offer = {
            id,
            offer_reference: `RZ-${String(id).padStart(6, '0')}`,
            submission_key,
            offer_type,
            product_name,
            quantity,
            price,
            delivery_location,
            trade_terms,
            payment_method,
            full_name,
            company,
            email,
            whatsapp,
            member_reference_no,
            expiry_days,
            issued_at,
            expires_at,
            status: 'PUBLISHED'
          }

          offers.push(offer)
          return { meta: { changes: 1, last_row_id: id } }
        },
        async all() {
          if (query.includes('FROM offers')) {
            assert.doesNotMatch(query, /SELECT\s+id,/i)
            return {
              results: [{
                role: 'Seller Offer',
                product_name: 'Crude Oil',
                quantity: '100 MT',
                price: null,
                delivery_location: 'Dubai',
                submitted_at: '2026-12-11T00:00:00.000Z'
              }]
            }
          }

          assert.match(query, /FROM public_offers/)
          assert.match(query, /WHERE status = 'PUBLISHED'/)
          assert.match(query, /ORDER BY issued_at DESC, id DESC/)
          assert.match(query, /LIMIT \? OFFSET \?/)

          const limit = values.at(-2)
          const offset = values.at(-1)
          const results = offers
            .filter(offer => offer.status === 'PUBLISHED')
            .sort((left, right) =>
              right.issued_at.localeCompare(left.issued_at) ||
              right.id - left.id
            )
            .slice(offset, offset + limit)
            .map(({
              offer_reference,
              offer_type,
              product_name,
              quantity,
              price,
              delivery_location,
              trade_terms,
              payment_method,
              issued_at,
              expiry_days,
              expires_at,
              status
            }) => ({
              offer_reference,
              role: offer_type,
              product_name,
              quantity,
              price,
              delivery_location,
              trade_terms,
              payment_method,
              issued_at,
              expiry_days,
              expires_at,
              status
            }))

          return { results }
        }
      }
    }
  }
}

const validOffer = {
  offer_type: 'Seller Offer',
  product_name: 'Light Crude Oil',
  quantity: '50,000 MT per month',
  price: 'On request',
  delivery_location: 'Dubai, UAE',
  trade_terms: 'CIF',
  payment_method: 'Bank L/C',
  identity_mode: 'new',
  full_name: 'Public Submitter',
  company: 'Example Trading',
  identity_role: 'Buyer',
  country: 'UAE',
  email: 'offers@example.com',
  whatsapp: '',
  member_reference_no: '',
  expiry_days: 7,
  terms_accepted: true
}

async function getSubmissionKey(DB) {
  const response = await worker.fetch(
    new Request('https://redzorix.test/api/public-offers/submission-key'),
    { DB }
  )
  const result = await response.json()

  assert.equal(response.status, 200)
  assert.match(
    result.submission_key,
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
  )
  return result.submission_key
}

async function postPublicOffer(DB, offer = validOffer, key = null) {
  const submissionKey = key || await getSubmissionKey(DB)

  return worker.fetch(
    new Request('https://redzorix.test/api/public-offers', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Idempotency-Key': submissionKey
      },
      body: JSON.stringify(offer)
    }),
    { DB }
  )
}

test('submission keys are generated by the Worker', async () => {
  const firstKey = await getSubmissionKey(createDatabase())
  const secondKey = await getSubmissionKey(createDatabase())

  assert.notEqual(firstKey, secondKey)
})

test('public submission appears in the listing without exposing private fields', async () => {
  const DB = createDatabase()
  const postResponse = await postPublicOffer(DB)
  const postData = await postResponse.json()

  assert.equal(postResponse.status, 201)
  assert.equal(postData.offer_reference, 'RZ-000001')
  assert.equal(postData.status, 'PUBLISHED')
  assert.ok(postData.issued_at)
  assert.ok(postData.expires_at)
  assert.match(postData.member_reference_no, /^[A-Z][0-9]{4}$/)
  assert.equal(DB.contacts.length, 2)
  assert.equal(DB.contacts[1].full_name, validOffer.full_name)
  assert.equal(
    Date.parse(postData.expires_at) - Date.parse(postData.issued_at),
    7 * 24 * 60 * 60 * 1000
  )

  for (const privateField of [
    'full_name',
    'company',
    'email',
    'whatsapp',
    'submission_key',
    'id'
  ]) {
    assert.equal(privateField in postData, false)
  }

  const getResponse = await worker.fetch(
    new Request('https://redzorix.test/api/public-offers?page=1'),
    { DB }
  )
  const result = await getResponse.json()

  assert.equal(getResponse.status, 200)
  assert.equal(result.offers.length, 1)
  assert.equal(result.offers[0].offer_reference, 'RZ-000001')
  assert.equal(result.offers[0].trade_terms, 'CIF')
  assert.equal(result.offers[0].payment_method, 'Bank L/C')
  assert.equal(result.offers[0].role, validOffer.offer_type)

  for (const privateField of [
    'id',
    'full_name',
    'company',
    'email',
    'whatsapp',
    'member_reference_no',
    'submission_key'
  ]) {
    assert.equal(privateField in result.offers[0], false)
  }
})

test('buyer requests are published through the same public offers table', async () => {
  const DB = createDatabase()
  const response = await postPublicOffer(DB, {
    ...validOffer,
    offer_type: 'Buyer Request'
  })

  assert.equal(response.status, 201)

  const listingResponse = await worker.fetch(
    new Request('https://redzorix.test/api/public-offers?page=1'),
    { DB }
  )
  const listing = await listingResponse.json()

  assert.equal(listing.offers.length, 1)
  assert.equal(listing.offers[0].role, 'Buyer Request')
})

test('a known member reference is looked up separately from Login User IDs', async () => {
  const DB = createDatabase()
  const response = await postPublicOffer(DB, {
    ...validOffer,
    identity_mode: 'reference',
    full_name: '',
    email: '',
    whatsapp: '',
    member_reference_no: 'MEMBER-REF-001'
  })

  assert.equal(response.status, 201)
  assert.equal(DB.offers[0].member_reference_no, 'MEMBER-REF-001')
  assert.equal(DB.contacts.length, 1)
})

test('contact-based submissions accept WhatsApp without an account or member reference', async () => {
  const DB = createDatabase()
  const response = await postPublicOffer(DB, {
    ...validOffer,
    email: '',
    whatsapp: '+971 50 123 4567'
  })

  assert.equal(response.status, 201)
  assert.equal(DB.contacts[1].email, '')
  assert.equal(DB.contacts[1].whatsapp, '+971 50 123 4567')
})

test('submissions without a member reference require a name and either contact method', async () => {
  const DB = createDatabase()
  const response = await postPublicOffer(DB, {
    ...validOffer,
    email: '',
    whatsapp: ''
  })
  const result = await response.json()

  assert.equal(response.status, 400)
  assert.match(result.error, /at least one contact method/)
  assert.equal(DB.offers.length, 0)
})

test('new identity registration requires country and at least one contact method', async () => {
  const DB = createDatabase()
  const response = await postPublicOffer(DB, {
    ...validOffer,
    full_name: '',
    email: '',
    whatsapp: '',
    country: ''
  })
  const result = await response.json()

  assert.equal(response.status, 400)
  assert.match(result.error, /Complete your full name, role, country/)
  assert.equal(DB.offers.length, 0)
  assert.equal(DB.contacts.length, 1)
})

test('unsupported expiry periods are rejected', async () => {
  const DB = createDatabase()
  const response = await postPublicOffer(DB, {
    ...validOffer,
    expiry_days: 2
  })

  assert.equal(response.status, 400)
  assert.equal(DB.offers.length, 0)
})

test('unknown member references are rejected without creating an identity', async () => {
  const DB = createDatabase()
  const response = await postPublicOffer(DB, {
    ...validOffer,
    identity_mode: 'reference',
    full_name: '',
    email: '',
    whatsapp: '',
    member_reference_no: 'UNKNOWN-REF'
  })
  const result = await response.json()

  assert.equal(response.status, 404)
  assert.match(result.error, /Member Reference Number was not found/)
  assert.equal(DB.offers.length, 0)
})

test('duplicate concurrent submissions with the same idempotency key create one offer', async () => {
  const DB = createDatabase()
  const key = await getSubmissionKey(DB)
  const responses = await Promise.all([
    postPublicOffer(DB, validOffer, key),
    postPublicOffer(DB, validOffer, key)
  ])
  const results = await Promise.all(responses.map(response => response.json()))

  assert.deepEqual(responses.map(response => response.status).sort(), [200, 201])
  assert.equal(DB.offers.length, 1)
  assert.equal(DB.contacts.length, 2)
  assert.equal(results[0].offer_reference, results[1].offer_reference)
})

test('offers are paginated newest-first in pages of ten', async () => {
  const DB = createDatabase()

  for (let index = 0; index < 11; index += 1) {
    const response = await postPublicOffer(DB, {
      ...validOffer,
      quantity: `Offer ${index + 1}`
    })
    assert.ok(response.status === 201 || response.status === 200)
  }

  const firstPageResponse = await worker.fetch(
    new Request('https://redzorix.test/api/public-offers?page=1'),
    { DB }
  )
  const firstPage = await firstPageResponse.json()
  const secondPageResponse = await worker.fetch(
    new Request('https://redzorix.test/api/public-offers?page=2'),
    { DB }
  )
  const secondPage = await secondPageResponse.json()

  assert.equal(firstPage.offers.length, 10)
  assert.equal(firstPage.total_pages, 2)
  assert.equal(firstPage.offers[0].offer_reference, 'RZ-000011')
  assert.equal(secondPage.offers.length, 1)
  assert.equal(secondPage.offers[0].offer_reference, 'RZ-000001')
})

test('expired offers are marked EXPIRED and remain in history', async () => {
  const DB = createDatabase()
  const response = await postPublicOffer(DB, {
    ...validOffer,
    expiry_days: 1
  })

  assert.equal(response.status, 201)
  DB.offers[0].expires_at = '2000-01-01T00:00:00.000Z'

  await worker.scheduled({}, { DB })

  const listingResponse = await worker.fetch(
    new Request('https://redzorix.test/api/public-offers'),
    { DB }
  )
  const listing = await listingResponse.json()

  assert.equal(DB.offers.length, 1)
  assert.equal(DB.offers[0].status, 'EXPIRED')
  assert.equal(listing.offers.length, 0)
  assert.equal(listing.total_offers, 0)
})

test('legacy member offer submission remains login-protected', async () => {
  const response = await worker.fetch(
    new Request('https://redzorix.test/api/offers', {
      method: 'POST'
    }),
    { DB: createDatabase() }
  )

  assert.equal(response.status, 401)
})

test('public legacy offers do not expose internal database IDs', async () => {
  const response = await worker.fetch(
    new Request('https://redzorix.test/api/offers'),
    { DB: createDatabase() }
  )
  const offers = await response.json()

  assert.equal(response.status, 200)
  assert.equal('id' in offers[0], false)
})

test('login and registration routes remain available', async () => {
  const registrationResponse = await worker.fetch(
    new Request('https://redzorix.test/api/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({})
    }),
    { DB: createDatabase() }
  )
  const loginResponse = await worker.fetch(
    new Request('https://redzorix.test/api/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({})
    }),
    { DB: createDatabase() }
  )

  assert.equal(registrationResponse.status, 400)
  assert.equal(loginResponse.status, 400)
})

test('public offer rejects delivery terms and payment methods outside the lists', async () => {
  for (const change of [{ trade_terms: 'ANYTHING' }, { payment_method: 'Bitcoin' }]) {
    const DB = createDatabase()
    const response = await postPublicOffer(DB, { ...validOffer, ...change })

    assert.equal(response.status, 400)
    assert.equal(DB.offers.length, 0)
  }
})
