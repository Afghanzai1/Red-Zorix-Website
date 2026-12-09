
import React, { useEffect, useState } from 'react'
import {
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
  FileText,
  Building2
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
  'Bitumen',
  'Other'
]

const initialForm = {
  role: 'Buyer',
  product_name: 'EN590 10 PPM',
  quantity: '',
  price: '',
  delivery_location: '',
  procedure_url: '',
  submitter_email: '',
  terms_accepted: false
}

function App() {
  const [offers, setOffers] = useState([])
  const [loadingOffers, setLoadingOffers] = useState(true)
  const [loadingSubmit, setLoadingSubmit] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [form, setForm] = useState(initialForm)
  const [message, setMessage] = useState(null)

  const loadOffers = async () => {
    setLoadingOffers(true)
    try {
      const response = await fetch(API)
      if (!response.ok) throw new Error('Could not load offers')
      const data = await response.json()
      setOffers(Array.isArray(data) ? data : (data.offers || []))
    } catch (error) {
      setOffers([])
    } finally {
      setLoadingOffers(false)
    }
  }

  useEffect(() => {
    loadOffers()
  }, [])

  const updateField = (event) => {
    const { name, value, type, checked } = event.target
    setForm((current) => ({
      ...current,
      [name]: type === 'checkbox' ? checked : value
    }))
  }

  const submitOffer = async (event) => {
    event.preventDefault()
    setMessage(null)

    if (!form.terms_accepted) {
      setMessage({
        type: 'error',
        text: 'Please accept the disclaimer before submitting.'
      })
      return
    }

    setLoadingSubmit(true)

    try {
      const response = await fetch(API, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form)
      })

      const result = await response.json().catch(() => ({}))

      if (!response.ok) {
        throw new Error(
          result.error || result.message || 'Submission failed.'
        )
      }

      setMessage({
        type: 'success',
        text: 'Your offer has been submitted successfully.'
      })

      setForm(initialForm)
      await loadOffers()

    } catch (error) {
      setMessage({
        type: 'error',
        text: error.message || 'Unable to submit your offer.'
      })
    } finally {
      setLoadingSubmit(false)
    }
  }

  const closeMenu = () => setMobileMenuOpen(false)

  return (
    <div className="rz-site">
      <header className="rz-header">
        <div className="rz-container rz-nav">

          <a className="rz-brand" href="#home" onClick={closeMenu}>
            <span className="rz-mark">RZ</span>
            <span>
              <strong>RED ZORIX</strong>
              <small>OIL TRADING LLC</small>
            </span>
          </a>

          <button
            className="rz-menu"
            type="button"
            aria-label="Toggle menu"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          >
            {mobileMenuOpen ? <X size={23} /> : <Menu size={23} />}
          </button>

          <nav className={`rz-links ${mobileMenuOpen ? 'open' : ''}`}>
            <a href="#home" onClick={closeMenu}>Home</a>
            <a href="#company" onClick={closeMenu}>Company</a>
            <a href="#products" onClick={closeMenu}>Products</a>
            <a href="#offers" onClick={closeMenu}>Oil Offers</a>
            <a href="#services" onClick={closeMenu}>Services</a>
            <a href="#contact" onClick={closeMenu}>Contact</a>
          </nav>

        </div>
      </header>

      <main>

        <section className="rz-hero" id="home">
          <div className="rz-container rz-hero-grid">

            <div>
              <div className="rz-eyebrow">
                International Oil & Energy Trading
              </div>

              <h1>
                Commercial Clarity. Verified Process. Responsible Execution.
              </h1>

              <p>
                RED ZORIX OIL TRADING LLC is a Dubai-based oil trading
                company focused on connecting commercial interests and
                supporting structured oil and petroleum product transactions.
              </p>

              <div className="rz-actions">
                <a className="rz-btn rz-btn-gold" href="#offers">
                  Explore Oil Offers <ArrowRight size={16} />
                </a>

                <a className="rz-btn rz-btn-outline" href="#contact">
                  Contact Red Zorix
                </a>
              </div>
            </div>

            <div className="rz-hero-panel">
              <h3>OUR COMMERCIAL APPROACH</h3>

              <div className="rz-metric">
                <ShieldCheck size={23} />
                <div>
                  <strong>Counterparty Awareness</strong>
                  <span>
                    Review available identity, authority and transaction evidence.
                  </span>
                </div>
              </div>

              <div className="rz-metric">
                <Globe2 size={23} />
                <div>
                  <strong>International Connections</strong>
                  <span>
                    Coordinate communication between relevant commercial parties.
                  </span>
                </div>
              </div>

              <div className="rz-metric">
                <Handshake size={23} />
                <div>
                  <strong>Structured Execution</strong>
                  <span>
                    Support clear procedures, documentation and practical planning.
                  </span>
                </div>
              </div>
            </div>

          </div>
        </section>

        <section className="rz-section rz-section-white" id="company">
          <div className="rz-container">

            <div className="rz-section-head">
              <div className="rz-kicker">About Red Zorix</div>

              <h2>Professional Oil Trading Coordination</h2>

              <p>
                Commercial decisions should be based on evidence,
                realistic procedures and risk awareness—not unsupported promises.
              </p>
            </div>

            <div className="rz-about-grid">

              <div className="rz-panel">
                <h3>Our Role</h3>

                <p>
                  RED ZORIX OIL TRADING LLC operates from Dubai, UAE.
                  We work to identify relevant buyer and seller interests,
                  clarify commercial requirements and coordinate communication
                  and transaction steps where there is a workable basis.
                </p>

                <p>
                  Our role in each transaction is defined by the actual mandate,
                  authority, documentation and written agreement between the parties.
                </p>
              </div>

              <div className="rz-panel">
                <h3>Our Working Principles</h3>

                <div className="rz-check-list">

                  <div className="rz-check">
                    <CheckCircle2 size={17} />
                    Evidence before claims and commitments.
                  </div>

                  <div className="rz-check">
                    <CheckCircle2 size={17} />
                    Clear identification of buyer, seller and intermediary roles.
                  </div>

                  <div className="rz-check">
                    <CheckCircle2 size={17} />
                    Practical review of procedures and transaction risks.
                  </div>

                  <div className="rz-check">
                    <CheckCircle2 size={17} />
                    Transparent communication and documented responsibilities.
                  </div>

                </div>
              </div>

            </div>
          </div>
        </section>

        <section className="rz-section" id="products">
          <div className="rz-container">

            <div className="rz-section-head">
              <div className="rz-kicker">Products</div>

              <h2>Crude Oil & Refined Petroleum Products</h2>

              <p>
                Commercial enquiries may cover the following product categories,
                subject to specification, origin, availability and agreed terms.
              </p>
            </div>

            <div className="rz-products">
              {products.filter((item) => item !== 'Other').map((product) => (
                <div className="rz-product" key={product}>
                  <Droplets size={18} />
                  {product}
                </div>
              ))}
            </div>

          </div>
        </section>

        <section className="rz-section rz-section-white" id="offers">
          <div className="rz-container">

            <div className="rz-section-head">
              <div className="rz-kicker">Commercial Exchange</div>
              <h2>Latest Oil Buying & Selling Offers</h2>
              <p>
                Review submitted commercial interests or publish a buyer,
                seller or broker offer using the form below.
              </p>
            </div>

            <div className="rz-offers-wrap">

              <div className="rz-offers-top">
                <h3>Published Offers</h3>

                <button
                  className="rz-btn rz-btn-outline"
                  style={{ color: '#203b5d', borderColor: '#dce3eb' }}
                  onClick={loadOffers}
                  type="button"
                >
                  <RefreshCw size={14} /> Refresh
                </button>
              </div>

              {loadingOffers ? (
                <div className="rz-loading">Loading offers...</div>
              ) : offers.length === 0 ? (
                <div className="rz-empty">
                  No published offers are currently available.
                </div>
              ) : (
                <div className="rz-table-scroll">
                  <table className="rz-table">
                    <thead>
                      <tr>
                        <th>Type</th>
                        <th>Product</th>
                        <th>Quantity</th>
                        <th>Price</th>
                        <th>Delivery Location</th>
                        <th>Procedure</th>
                      </tr>
                    </thead>

                    <tbody>
                      {offers.map((offer, index) => (
                        <tr key={offer.id || index}>
                          <td>
                            <span className="rz-role">
                              {offer.role}
                            </span>
                          </td>

                          <td>{offer.product_name}</td>
                          <td>{offer.quantity}</td>
                          <td>{offer.price || 'On request'}</td>
                          <td>{offer.delivery_location}</td>

                          <td>
                            {offer.procedure_url ? (
                              <a
                                href={offer.procedure_url}
                                target="_blank"
                                rel="noreferrer"
                              >
                                View <FileText size={13} />
                              </a>
                            ) : '—'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

            </div>

            <div style={{ height: 24 }} />

            <div className="rz-panel">
              <h3>Submit a Commercial Offer</h3>

              <p>
                Complete the fields below. Do not submit confidential
                banking details, passport copies or sensitive personal
                documents through this public form.
              </p>

              <form onSubmit={submitOffer}>
                <div className="rz-form-grid">

                  <div className="rz-field">
                    <label htmlFor="role">I am a *</label>

                    <select
                      id="role"
                      name="role"
                      value={form.role}
                      onChange={updateField}
                      required
                    >
                      <option value="Buyer">Buyer</option>
                      <option value="Seller">Seller</option>
                      <option value="Broker">Broker / Intermediary</option>
                    </select>
                  </div>

                  <div className="rz-field">
                    <label htmlFor="product_name">Product *</label>

                    <select
                      id="product_name"
                      name="product_name"
                      value={form.product_name}
                      onChange={updateField}
                      required
                    >
                      {products.map((product) => (
                        <option key={product} value={product}>
                          {product}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="rz-field">
                    <label htmlFor="quantity">Quantity / Volume *</label>

                    <input
                      id="quantity"
                      name="quantity"
                      value={form.quantity}
                      onChange={updateField}
                      placeholder="e.g. 50,000 MT per month"
                      required
                    />
                  </div>

                  <div className="rz-field">
                    <label htmlFor="price">Price / Pricing Terms</label>

                    <input
                      id="price"
                      name="price"
                      value={form.price}
                      onChange={updateField}
                      placeholder="e.g. Platts + premium / On request"
                    />
                  </div>

                  <div className="rz-field">
                    <label htmlFor="delivery_location">
                      Delivery Location *
                    </label>

                    <input
                      id="delivery_location"
                      name="delivery_location"
                      value={form.delivery_location}
                      onChange={updateField}
                      placeholder="Port, country or delivery basis"
                      required
                    />
                  </div>

                  <div className="rz-field">
                    <label htmlFor="submitter_email">Business Email</label>

                    <input
                      id="submitter_email"
                      name="submitter_email"
                      type="email"
                      value={form.submitter_email}
                      onChange={updateField}
                      placeholder="name@company.com"
                    />
                  </div>

                  <div className="rz-field rz-field-full">
                    <label htmlFor="procedure_url">
                      Procedure / Supporting Document Link
                    </label>

                    <input
                      id="procedure_url"
                      name="procedure_url"
                      type="url"
                      value={form.procedure_url}
                      onChange={updateField}
                      placeholder="https://..."
                    />
                  </div>

                  <div className="rz-field rz-field-full">
                    <label className="rz-terms">
                      <input
                        type="checkbox"
                        name="terms_accepted"
                        checked={form.terms_accepted}
                        onChange={updateField}
                      />

                      <span>
                        I confirm that the information submitted is accurate
                        to the best of my knowledge and I accept the disclaimer below.
                      </span>
                    </label>
                  </div>

                  <div className="rz-field rz-field-full">
                    <button
                      className="rz-btn rz-btn-gold rz-submit"
                      type="submit"
                      disabled={loadingSubmit}
                    >
                      {loadingSubmit
                        ? 'Submitting...'
                        : <>Submit Offer <Send size={15} /></>}
                    </button>
                  </div>

                </div>

                {message && (
                  <div
                    className={`rz-message ${
                      message.type === 'success' ? 'rz-success' : 'rz-error'
                    }`}
                    role="status"
                  >
                    {message.text}
                  </div>
                )}

              </form>
            </div>

            <div style={{ height: 18 }} />

            <div className="rz-disclaimer">
              <strong>Important Notice:</strong> Offers and information
              submitted by users are provided by the submitters. Publication
              on this website does not mean that RED ZORIX OIL TRADING LLC
              has independently verified, approved or guaranteed the identity,
              authority, product, availability, title, financial capacity or
              performance of any party. All parties must conduct their own
              due diligence and agree transaction terms directly in properly
              executed documents. Do not rely on an online offer as proof
              of product or funds.
            </div>

          </div>
        </section>

        <section className="rz-section" id="services">
          <div className="rz-container">

            <div className="rz-section-head">
              <div className="rz-kicker">What We Do</div>
              <h2>Our Commercial Services</h2>
              <p>
                Practical support for international oil and petroleum
                product transactions, subject to agreed scope and mandate.
              </p>
            </div>

            <div className="rz-services-grid">

              <div className="rz-service-card">
                <div className="rz-service-icon">
                  <Droplets size={25} />
                </div>
                <h3>Oil Trading</h3>
                <p>
                  Crude oil and refined petroleum product trading
                  opportunities, based on product specifications,
                  commercial terms and counterparty requirements.
                </p>
              </div>

              <div className="rz-service-card">
                <div className="rz-service-icon">
                  <Handshake size={25} />
                </div>
                <h3>Commercial Coordination</h3>
                <p>
                  Communication and coordination between buyers,
                  sellers and authorized commercial representatives.
                </p>
              </div>

              <div className="rz-service-card">
                <div className="rz-service-icon">
                  <ShieldCheck size={25} />
                </div>
                <h3>Commercial Risk Awareness</h3>
                <p>
                  Review of available transaction information,
                  identification of potential risks and support
                  for more structured commercial decisions.
                </p>
              </div>

              <div className="rz-service-card">
                <div className="rz-service-icon">
                  <FileText size={25} />
                </div>
                <h3>Transaction Documentation</h3>
                <p>
                  Support in organizing commercial requirements,
                  reviewing transaction procedures and coordinating
                  documentation between relevant parties.
                </p>
              </div>

            </div>
          </div>
        </section>

        <section className="rz-section rz-section-white" id="contact">
          <div className="rz-container">

            <div className="rz-section-head">
              <div className="rz-kicker">Get in Touch</div>
              <h2>Contact RED ZORIX</h2>
              <p>
                For oil trading enquiries, commercial cooperation
                and business communication, contact our Dubai office.
              </p>
            </div>

            <div className="rz-contact-grid">

              <div className="rz-panel">
                <h3>RED ZORIX OIL TRADING LLC</h3>

                <div className="rz-contact-item">
                  <Building2 size={20} />
                  <div>
                    <strong>Business Location</strong>
                    <span>Dubai, United Arab Emirates</span>
                  </div>
                </div>

                <div className="rz-contact-item">
                  <Globe2 size={20} />
                  <div>
                    <strong>Website</strong>
                    <a href="https://redzorix.com" target="_blank" rel="noreferrer">
                      www.redzorix.com
                    </a>
                  </div>
                </div>

                <div className="rz-contact-item">
                  <Mail size={20} />
                  <div>
                    <strong>Email</strong>
                    <a href="mailto:info@redzorix.com">
                      info@redzorix.com
                    </a>
                  </div>
                </div>

                <div className="rz-contact-item">
                  <Phone size={20} />
                  <div>
                    <strong>WhatsApp</strong>
                    <span>Contact us by email for business enquiries.</span>
                  </div>
                </div>
              </div>

              <div className="rz-contact-panel">
                <h3>Discuss a Commercial Requirement</h3>

                <p>
                  Send your company introduction, product requirement
                  or commercial enquiry to our business email.
                </p>

                <a
                  className="rz-btn rz-btn-gold"
                  href="mailto:info@redzorix.com?subject=RED%20ZORIX%20Commercial%20Enquiry"
                >
                  <Mail size={16} /> Email Red Zorix
                </a>

                <div className="rz-contact-note">
                  Please do not send original identity documents,
                  bank credentials or confidential financial information
                  through an unsecured channel.
                </div>
              </div>

            </div>
          </div>
        </section>

      </main>

      <footer className="rz-footer">
        <div className="rz-container rz-footer-inner">

          <div className="rz-footer-brand">
            <strong>RED ZORIX OIL TRADING LLC</strong>
            <span>International Oil & Energy Trading</span>
          </div>

          <div className="rz-footer-links">
            <a href="#home">Home</a>
            <a href="#company">Company</a>
            <a href="#products">Products</a>
            <a href="#offers">Oil Offers</a>
            <a href="#services">Services</a>
            <a href="#contact">Contact</a>
          </div>

          <div className="rz-footer-bottom">
            <span>
              © {new Date().getFullYear()} RED ZORIX OIL TRADING LLC.
              All rights reserved.
            </span>
            <a href="https://redzorix.com" target="_blank" rel="noreferrer">
              redzorix.com
            </a>
          </div>

        </div>
      </footer>

    </div>
  )
}

export default App
