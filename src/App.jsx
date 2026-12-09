import React from 'react'
import {
  ArrowRight,
  ShieldCheck,
  Globe2,
  Droplets,
  ArrowRight,
  ShieldCheck,
  Globe2,
  Droplets,
  Handshake,
  Mail,
  Phone,
  Menu,
  X,
  CheckCircle2,
  Send,
  RefreshCw,
  FileText
} from 'lucide-react'

const API = '/api/offers'

const products = [
  'Crude Oil',
  'EN590 10 PPM',
  'Diesel Gasoil',
  'Jet A-1',
  'LPG',
  'Fuel Oil',
  'Granular Sulphur',
  'Bitumen'
]

const services = [
  {
    icon: ShieldCheck,
    title: 'Counterparty Review',
    text: 'Structured review of counterparties, commercial authority and available transaction evidence.'
  },
  {
    icon: Globe2,
    title: 'Commercial Coordination',
    text: 'Connecting commercial interests and coordinating communication between parties.'
  },
  {
    icon: Handshake,
    title: 'Transaction Support',
    text: 'Supporting negotiations, documentation review and practical transaction planning.'
  }
]

const disclaimer = `RED ZORIX OIL TRADING LLC operates as an independent oil trading information and business connection platform. Buyers, sellers, and brokers may independently submit and publish their oil buying or selling offers through our online platform. RED ZORIX facilitates the publication of submitted offers and connects interested parties. The information displayed is provided by the respective submitters and is not independently verified or guaranteed by RED ZORIX. RED ZORIX does not warrant the accuracy, authenticity, availability, ownership, financial capacity, or performance of any party or offer. All parties are responsible for conducting their own due diligence, verification, negotiations, and contractual arrangements before entering into any transaction. Publication of an offer does not constitute an endorsement, verification, or guarantee by RED ZORIX.`

export default function App() {
  const [menuOpen, setMenuOpen] = React.useState(false)
  const [offers, setOffers] = React.useState([])
  const [loadingOffers, setLoadingOffers] = React.useState(true)
  const [submitting, setSubmitting] = React.useState(false)
  const [message, setMessage] = React.useState('')
  const [messageType, setMessageType] = React.useState('')
  const [accepted, setAccepted] = React.useState(false)

  const [form, setForm] = React.useState({
    role: 'Buyer',
    product_name: '',
    quantity: '',
    price: '',
    delivery_location: '',
    procedure_url: ''
  })

  const closeMenu = () => setMenuOpen(false)

  const updateField = (event) => {
    const { name, value } = event.target
    setForm(previous => ({
      ...previous,
      [name]: value
    }))
  }

  const loadOffers = async () => {
    setLoadingOffers(true)

    try {
      const response = await fetch(API)

      if (!response.ok) {
        throw new Error('Unable to load offers')
      }

      const data = await response.json()
      setOffers(Array.isArray(data) ? data : [])

    } catch {
      setMessage('Offers could not be loaded. Please try again later.')
      setMessageType('error')

    } finally {
      setLoadingOffers(false)
    }
  }

  React.useEffect(() => {
    loadOffers()
  }, [])

  const submitOffer = async (event) => {
    event.preventDefault()

    setMessage('')
    setMessageType('')

    if (!accepted) {
      setMessage('Please accept the disclaimer before submitting.')
      setMessageType('error')
      return
    }

    setSubmitting(true)

    try {
      const response = await fetch(API, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          ...form,
          terms_accepted: true
        })
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(
          result.error || 'Unable to publish your offer.'
        )
      }

      setMessage('Your offer has been published successfully.')
      setMessageType('success')

      setForm({
        role: 'Buyer',
        product_name: '',
        quantity: '',
        price: '',
        delivery_location: '',
        procedure_url: ''
      })

      setAccepted(false)

      await loadOffers()

    } catch (error) {
      setMessage(
        error.message || 'Submission failed. Please try again.'
      )
      setMessageType('error')

    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="site">

      <header className="header">

        <a className="brand" href="#">
          <span className="brand-mark">RZ</span>
          <span>
            <strong>RED ZORIX</strong>
            <small>OIL TRADING LLC</small>
          </span>
        </a>

        <button
          className="menu-toggle"
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label="Toggle menu"
        >
          {menuOpen ? <X /> : <Menu />}
        </button>

        <nav className={menuOpen ? 'nav open' : 'nav'}>
          <a href="#about" onClick={closeMenu}>About Us</a>
          <a href="#products" onClick={closeMenu}>Products</a>
          <a href="#offers" onClick={closeMenu}>Oil Offers</a>
          <a href="#services" onClick={closeMenu}>Services</a>
          <a href="#contact" onClick={closeMenu}>Contact</a>

          <a
            className="nav-cta"
            href="#submit-offer"
            onClick={closeMenu}
          >
            Submit an Offer <ArrowRight size={16} />
          </a>
        </nav>

      </header>

      <main>

        <section className="hero">

          <div className="hero-content">

            <span className="eyebrow">
              ENERGY · TRADE · PARTNERSHIP
            </span>

            <h1>Connecting Global Energy Markets.</h1>

            <p>
              Commercial coordination and transaction support
              for international oil and petroleum product trade.
            </p>

            <div className="hero-actions">

              <a className="btn-primary" href="#submit-offer">
                Submit an Oil Offer <ArrowRight size={17} />
              </a>

              <a className="btn-outline" href="#products">
                Explore Products
              </a>

            </div>

            <div className="hero-note">
              <ShieldCheck size={17} />
              Verification. Analysis. Responsible Execution.
            </div>

          </div>

          <div className="hero-visual">
            <div className="visual-card">
              <Droplets size={38} />
              <span>GLOBAL COMMODITY TRADE</span>
              <strong>OIL FOR MONEY</strong>
              <small>ENERGY · TRADE · PARTNERSHIP</small>
            </div>
          </div>

        </section>

        <section className="trust-strip">
          <div>
            <strong>01</strong>
            <span>Market Analysis</span>
          </div>
          <div>
            <strong>02</strong>
            <span>Commercial Review</span>
          </div>
          <div>
            <strong>03</strong>
            <span>Execution Planning</span>
          </div>
          <div>
            <strong>04</strong>
            <span>Risk Awareness</span>
          </div>
        </section>

        <section className="section about" id="about">

          <div className="section-heading">
            <span className="eyebrow">WHO WE ARE</span>
            <h2>
              Trade with clarity.
              <br />
              Proceed with evidence.
            </h2>
          </div>

          <div className="about-text">

            <p>
              RED ZORIX OIL TRADING LLC is a Dubai-based company
              focused on international crude oil and refined petroleum
              product trading opportunities.
            </p>

            <p>
              Our approach emphasizes commercial clarity, documented
              communication and practical risk awareness throughout
              the transaction process.
            </p>

            <a className="text-link" href="#services">
              Discover our approach <ArrowRight size={16} />
            </a>

          </div>

        </section>

        <section className="section products" id="products">

          <div className="section-title">
            <span className="eyebrow">OUR COMMODITIES</span>
            <h2>Oil & Petroleum Products</h2>
            <p>
              Commercial interests across selected global energy commodities.
            </p>
          </div>

          <div className="product-grid">

            {products.map((product, index) => (
              <div className="product-card" key={product}>

                <span className="product-number">
                  {String(index + 1).padStart(2, '0')}
                </span>

                <Droplets size={25} />

                <h3>{product}</h3>

                <span className="product-arrow">
                  <ArrowRight size={17} />
                </span>

              </div>
            ))}

          </div>

        </section>

        <section className="section offers-section" id="offers">

          <div className="section-title">
            <span className="eyebrow">
              BUYERS · SELLERS · BROKERS
            </span>

            <h2>Latest Oil Buying & Selling Offers</h2>

            <p>
              Browse submitted opportunities or publish your own
              commercial requirement.
            </p>
          </div>

          <div className="offers-toolbar">

            <strong>Published Offers</strong>

            <button
              type="button"
              onClick={loadOffers}
              className="refresh-button"
            >
              <RefreshCw size={16} />
              Refresh Offers
            </button>

          </div>

          {loadingOffers ? (

            <p className="offers-status">
              Loading offers...
            </p>

          ) : offers.length === 0 ? (

            <div className="offers-empty">
              <Droplets size={30} />
              <h3>No published offers yet</h3>
              <p>Newly submitted offers will appear here.</p>
            </div>

          ) : (

            <div className="offers-list">

              {offers.map(offer => (

                <article className="offer-card" key={offer.id}>

                  <div className="offer-card-heading">
                    <Droplets size={21} />
                    <h3>{offer.product_name}</h3>
                  </div>

                  <div className="offer-details">

                    <div>
                      <small>Quantity</small>
                      <strong>{offer.quantity}</strong>
                    </div>

                    <div>
                      <small>Price</small>
                      <strong>{offer.price}</strong>
                    </div>

                    <div>
                      <small>Delivery Location</small>
                      <strong>{offer.delivery_location}</strong>
                    </div>

                  </div>

                  {offer.procedure_url && (
                    <a
                      className="procedure-link"
                      href={offer.procedure_url}
                      target="_blank"
                      rel="noreferrer"
                    >
                      <FileText size={16} />
                      View Procedure
                    </a>
                  )}

                </article>

              ))}

            </div>

          )}

          <div className="submit-offer-callout">

            <div>
              <span className="eyebrow">HAVE A REQUIREMENT?</span>
              <h3>Publish your oil offer.</h3>
              <p>
                Buyers, sellers and brokers can submit offers online.
              </p>
            </div>

            <a className="btn-primary" href="#submit-offer">
              Submit an Offer <ArrowRight size={17} />
            </a>

          </div>

        </section>

        <section className="section submit-section" id="submit-offer">

          <div className="section-title">
            <span className="eyebrow">ONLINE OFFER SUBMISSION</span>
            <h2>Submit an Oil Offer</h2>
            <p>
              Complete the form below. Published information is supplied
              by the submitting party.
            </p>
          </div>

          <form className="offer-form" onSubmit={submitOffer}>

            <div className="form-field">

              <label htmlFor="role">
                Your Commercial Role *
              </label>

              <select
                id="role"
                name="role"
                value={form.role}
                onChange={updateField}
                required
              >
                <option value="Buyer">Buyer</option>
                <option value="Seller">Seller</option>
                <option value="Broker">Broker</option>
              </select>

            </div>

            <div className="form-field">

              <label htmlFor="product_name">
                Product Name *
              </label>

              <input
                id="product_name"
                name="product_name"
                value={form.product_name}
                onChange={updateField}
                placeholder="e.g. EN590 10 PPM"
                maxLength={150}
                required
              />

            </div>

            <div className="form-field">

              <label htmlFor="quantity">Quantity *</label>

              <input
                id="quantity"
                name="quantity"
                value={form.quantity}
                onChange={updateField}
                placeholder="e.g. 50,000 MT per month"
                maxLength={100}
                required
              />

            </div>

            <div className="form-field">

              <label htmlFor="price">Price *</label>

              <input
                id="price"
                name="price"
                value={form.price}
                onChange={updateField}
                placeholder="e.g. USD 620 / MT"
                maxLength={100}
                required
              />

            </div>

            <div className="form-field">

              <label htmlFor="delivery_location">
                Delivery Location *
              </label>

              <input
                id="delivery_location"
                name="delivery_location"
                value={form.delivery_location}
                onChange={updateField}
                placeholder="e.g. FOB Fujairah, UAE"
                maxLength={200}
                required
              />

            </div>

            <div className="form-field full-width">

              <label htmlFor="procedure_url">
                Attach Procedure – Document Link *
              </label>

              <input
                id="procedure_url"
                name="procedure_url"
                type="url"
                value={form.procedure_url}
                onChange={updateField}
                placeholder="https://..."
                maxLength={2000}
                required
              />

              <small>
                Provide a link to your procedure document.
                Direct PDF upload will be added separately.
              </small>

            </div>

            <div className="form-disclaimer">

              <h3>
                <ShieldCheck size={19} />
                Publication Disclaimer
              </h3>

              <p>{disclaimer}</p>

              <label className="acceptance">

                <input
                  type="checkbox"
                  checked={accepted}
                  onChange={event => setAccepted(event.target.checked)}
                  required
                />

                <span>
                  I confirm that the information I submit is provided by me,
                  and I have read and accepted the publication disclaimer.
                </span>

              </label>

            </div>

            {message && (
              <div
                className={`form-message ${messageType}`}
                role="status"
              >
                {message}
              </div>
            )}

            <button
              className="btn-primary submit-button"
              type="submit"
              disabled={submitting}
            >
              {submitting
                ? 'Publishing...'
                : 'Submit & Publish Offer'}

              <Send size={17} />
            </button>

          </form>

        </section>

        <section className="section services" id="services">

          <div className="section-title">
            <span className="eyebrow">WHAT WE DO</span>
            <h2>Commercial Support</h2>
            <p>
              A structured approach to international trade opportunities.
            </p>
          </div>

          <div className="service-grid">

            {services.map(({ icon: Icon, title, text }) => (

              <article className="service-card" key={title}>

                <div className="service-icon">
                  <Icon size={27} />
                </div>

                <h3>{title}</h3>
                <p>{text}</p>

              </article>

            ))}

          </div>

        </section>

        <section className="principles">

          <span className="eyebrow">OUR PRINCIPLES</span>

          <h2>
            Claims are not proof.
            <br />
            Evidence matters.
          </h2>

          <p>
            Our decisions are guided by market analysis, verification,
            execution planning and risk awareness — not verbal promises
            or unsupported documents.
          </p>

          <div className="principle-points">

            <span>
              <CheckCircle2 />
              Documented communication
            </span>

            <span>
              <CheckCircle2 />
              Clear commercial roles
            </span>

            <span>
              <CheckCircle2 />
              Evidence-based assessment
            </span>

          </div>

        </section>

        <section className="contact section" id="contact">

          <div>
            <span className="eyebrow">START A CONVERSATION</span>

            <h2>
              Discuss a genuine
              <br />
              trade opportunity.
            </h2>

            <p>
              Contact our team with your commercial requirements.
            </p>
          </div>

          <div className="contact-card">

            <a href="mailto:info@redzorix.com">
              <Mail />
              info@redzorix.com
            </a>

            <a
              href="https://wa.me/971585269898"
              target="_blank"
              rel="noreferrer"
            >
              <Phone />
              +971 58 526 9898
            </a>

            <span>
              <Globe2 />
              Dubai, United Arab Emirates
            </span>

          </div>

        </section>

        <section className="disclaimer">
          <ShieldCheck size={21} />
          <p>{disclaimer}</p>
        </section>

      </main>

      <footer className="footer">

        <a className="brand footer-brand" href="#">
          <span className="brand-mark">RZ</span>
          <span>
            <strong>RED ZORIX</strong>
            <small>OIL TRADING LLC</small>
          </span>
        </a>

        <span>ENERGY · TRADE · PARTNERSHIP</span>

        <span>
          © {new Date().getFullYear()} RED ZORIX OIL TRADING LLC
        </span>

        <strong>OIL FOR MONEY</strong>

      </footer>

    </div>
  )
}
