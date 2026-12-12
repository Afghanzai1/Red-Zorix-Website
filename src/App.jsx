
import React, { useEffect, useRef, useState } from 'react'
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
  Building2,
  LogIn,
  LogOut,
  UserPlus,
  Filter,
  Copy,
  MessageCircle
} from 'lucide-react'
import './rz-updates.css'

const API = '/api'

const ACADEMY_URL = 'https://rzoilacademy.store'
const OILDEXT_URL = 'https://oildext.online'
const REDZORIX_SITE_URL = 'https://redzorix.site'

const COMPANY_WHATSAPP_NUMBER = '971585279898'
const COMPANY_WHATSAPP_DISPLAY = '+971585279898'
const PERSONAL_WHATSAPP_NUMBER = '971585269898'
const PERSONAL_WHATSAPP_DISPLAY = '+971585269898'

const products = [
  'Light Crude Oil',
  'Light Naphtha',
  'EN590 - 10 PPM',
  'D2 - 5000 PPM',
  'Gasoline 92-96',
  'Jet A-1',
  'Base Oil',
  'Granular Sulphur',
  'Urea 46%',
  'Bitumen',
  'LPG',
  'LNG',
  'Other Products'
]

const productButtons = [
  'Light Crude Oil',
  'Light Naphtha',
  'EN590 - 10 PPM',
  'D2 - 5000 PPM',
  'Gasoline 92-96',
  'Jet A-1',
  'Base Oil',
  'Granular Sulphur',
  'Urea 46%',
  'Bitumen',
  'LPG',
  'LNG',
  'Other Products'
]

const initialRegistration = {
  full_name: '',
  company: '',
  role: 'Buyer',
  country: '',
  email: '',
  whatsapp: '',
  password: ''
}

const initialLogin = {
  user_id: '',
  password: ''
}

const initialOffer = {
  offer_type: 'Seller Offer',
  product_name: products[0],
  quantity: '',
  price: '',
  delivery_location: '',
  terms_accepted: false
}

const initialPublicOffer = {
  offer_type: 'Seller Offer',
  product_name: products[0],
  quantity: '',
  price: '',
  delivery_location: '',
  identity_mode: 'new',
  full_name: '',
  company: '',
  identity_role: 'Buyer',
  country: '',
  email: '',
  whatsapp: '',
  member_reference_no: '',
  expiry_days: 7,
  terms_accepted: false
}

const formatDate = value => new Date(value).toLocaleDateString()

// Opens a WhatsApp chat with the company number, pre-filled with the offer reference.
const buildWhatsAppInquiryUrl = reference => {
  const message = `Hello RED ZORIX, I am interested in Offer ${reference}. Please provide further information.`
  return `https://wa.me/${COMPANY_WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`
}

// Public details only. Submitter identity fields are never part of the published offer data.
const buildOfferDetailsText = item => [
  `Offer Reference: ${item.offer_reference}`,
  `Offer Type: ${item.role}`,
  `Product: ${item.product_name}`,
  `Quantity (MT): ${item.quantity}`,
  `Price per MT (USD): ${item.price || 'On request'}`,
  `Delivery Location: ${item.delivery_location}`,
  `Issue Date: ${formatDate(item.issued_at)}`,
  `Expiry Date: ${formatDate(item.expires_at)}`,
  `Status: ${item.status}`
].join('\n')

const copyToClipboard = async text => {
  if (navigator.clipboard && window.isSecureContext) {
    await navigator.clipboard.writeText(text)
    return
  }

  // Fallback for browsers or non-HTTPS contexts without the async Clipboard API.
  const textarea = document.createElement('textarea')
  textarea.value = text
  textarea.setAttribute('readonly', '')
  textarea.style.position = 'fixed'
  textarea.style.opacity = '0'
  document.body.appendChild(textarea)
  textarea.select()

  const copied = document.execCommand('copy')
  document.body.removeChild(textarea)

  if (!copied) {
    throw new Error('Clipboard copy was not accepted by the browser.')
  }
}

function App() {
  const [offers, setOffers] = useState([])
  const [loadingOffers, setLoadingOffers] = useState(true)
  const [offersError, setOffersError] = useState('')
  const [offerPage, setOfferPage] = useState(1)
  const [totalOfferPages, setTotalOfferPages] = useState(0)
  const [totalPublicOffers, setTotalPublicOffers] = useState(0)
  const [loadingSubmit, setLoadingSubmit] = useState(false)
  const [loadingPublicSubmit, setLoadingPublicSubmit] = useState(false)
  const [publicFormOpen, setPublicFormOpen] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  const [user, setUser] = useState(null)
  const [checkingSession, setCheckingSession] = useState(true)

  const [registration, setRegistration] = useState(initialRegistration)
  const [login, setLogin] = useState(initialLogin)
  const [offer, setOffer] = useState(initialOffer)
  const [publicOffer, setPublicOffer] = useState(initialPublicOffer)
  const [customProduct, setCustomProduct] = useState('')
  const [customPublicProduct, setCustomPublicProduct] = useState('')
  const [attachment, setAttachment] = useState(null)

  const [authMessage, setAuthMessage] = useState(null)
  const [offerMessage, setOfferMessage] = useState(null)
  const [publicOfferMessage, setPublicOfferMessage] = useState(null)
  const [copyFeedback, setCopyFeedback] = useState(null)
  const publicSubmissionKey = useRef(null)

  const [authMode, setAuthMode] = useState('login')
  const [selectedProduct, setSelectedProduct] = useState('All')
  const [myOffers, setMyOffers] = useState([])
  const [loadingMyOffers, setLoadingMyOffers] = useState(false)

  const closeMenu = () => setMobileMenuOpen(false)

  const openPublicOfferForm = () => {
    setPublicOfferMessage(null)
    setPublicFormOpen(true)
    requestAnimationFrame(() => {
      document.getElementById('submit-offer')?.scrollIntoView({
        behavior: 'smooth',
        block: 'start'
      })
    })
  }

  const loadOffers = async (page = offerPage, product = selectedProduct) => {
    setLoadingOffers(true)
    setOffersError('')

    try {
      const params = new URLSearchParams({
        page: String(page)
      })

      if (product !== 'All') {
        params.set('product', product)
      }

      const response = await fetch(`${API}/public-offers?${params}`)

      if (!response.ok) {
        const result = await response.json().catch(() => ({}))
        throw new Error(result.error || 'Could not load published offers.')
      }

      const data = await response.json()
      if (
        !data ||
        !Array.isArray(data.offers) ||
        !Number.isInteger(data.page) ||
        !Number.isInteger(data.total_pages) ||
        !Number.isInteger(data.total_offers)
      ) {
        throw new Error('The published offers response was invalid.')
      }
      setOffers(data.offers)
      setOfferPage(data.page)
      setTotalOfferPages(data.total_pages)
      setTotalPublicOffers(data.total_offers)
    } catch (error) {
      setOffers([])
      setTotalOfferPages(0)
      setTotalPublicOffers(0)
      setOffersError(error.message || 'Could not load published offers.')
    } finally {
      setLoadingOffers(false)
    }
  }

  const loadSession = async () => {
    setCheckingSession(true)

    try {
      const response = await fetch(`${API}/session`, {
        credentials: 'same-origin'
      })

      const data = await response.json()

      if (response.ok && data.authenticated && data.user) {
        setUser(data.user)
      } else {
        setUser(null)
      }
    } catch (error) {
      setUser(null)
    } finally {
      setCheckingSession(false)
    }
  }

  const loadMyOffers = async () => {
    if (!user) return

    setLoadingMyOffers(true)

    try {
      const response = await fetch(`${API}/my/offers`, {
        credentials: 'same-origin'
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Unable to load your offers.')
      }

      setMyOffers(Array.isArray(data) ? data : [])
    } catch (error) {
      setMyOffers([])
    } finally {
      setLoadingMyOffers(false)
    }
  }

  useEffect(() => {
    loadOffers()
    loadSession()
  }, [])

  useEffect(() => {
    if (user) {
      loadMyOffers()
    } else {
      setMyOffers([])
    }
  }, [user])

  const updateRegistration = (event) => {
    const { name, value } = event.target

    setRegistration(current => ({
      ...current,
      [name]: value
    }))
  }

  const updateLogin = (event) => {
    const { name, value } = event.target

    setLogin(current => ({
      ...current,
      [name]: value
    }))
  }

  const updateOffer = (event) => {
    const { name, value, type, checked } = event.target

    setOffer(current => ({
      ...current,
      [name]: type === 'checkbox' ? checked : value
    }))
  }

  const updatePublicOffer = (event) => {
    const { name, value, type, checked } = event.target

    if (name === 'identity_mode') {
      setPublicOffer(current => ({
        ...current,
        identity_mode: value,
        member_reference_no: '',
        full_name: '',
        company: '',
        identity_role: 'Buyer',
        country: '',
        email: '',
        whatsapp: ''
      }))
      return
    }

    setPublicOffer(current => ({
      ...current,
      [name]: type === 'checkbox' ? checked : value
    }))
  }

  const registerUser = async (event) => {
    event.preventDefault()
    setAuthMessage(null)

    try {
      const response = await fetch(`${API}/register`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        credentials: 'same-origin',
        body: JSON.stringify(registration)
      })

      const result = await response.json().catch(() => ({}))

      if (!response.ok) {
        throw new Error(result.error || 'Registration failed.')
      }

      await loadSession()

      setAuthMessage({
        type: 'success',
        text: `Registration completed. Your permanent User ID is ${result.user_id}. Please keep it safe.`
      })

      setRegistration(initialRegistration)
      setAuthMode('login')

    } catch (error) {
      setAuthMessage({
        type: 'error',
        text: error.message || 'Unable to complete registration.'
      })
    }
  }

  const loginUser = async (event) => {
    event.preventDefault()
    setAuthMessage(null)

    try {
      const response = await fetch(`${API}/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        credentials: 'same-origin',
        body: JSON.stringify(login)
      })

      const result = await response.json().catch(() => ({}))

      if (!response.ok) {
        throw new Error(result.error || 'Login failed.')
      }

      setLogin(initialLogin)
      await loadSession()

      setAuthMessage({
        type: 'success',
        text: 'You are now logged in.'
      })

    } catch (error) {
      setAuthMessage({
        type: 'error',
        text: error.message || 'Unable to log in.'
      })
    }
  }

  const logoutUser = async () => {
    setAuthMessage(null)

    try {
      const response = await fetch(`${API}/logout`, {
        method: 'POST',
        credentials: 'same-origin'
      })

      if (!response.ok) {
        throw new Error('Logout failed.')
      }

      setUser(null)
      setMyOffers([])
      setAuthMessage({
        type: 'success',
        text: 'You have logged out successfully.'
      })

    } catch (error) {
      setAuthMessage({
        type: 'error',
        text: error.message || 'Unable to log out.'
      })
    }
  }

  const submitOffer = async (event) => {
    event.preventDefault()
    setOfferMessage(null)

    if (!user) {
      setOfferMessage({
        type: 'error',
        text: 'Please log in before submitting an offer.'
      })
      return
    }

    if (!offer.terms_accepted) {
      setOfferMessage({
        type: 'error',
        text: 'Please accept the disclaimer before submitting.'
      })
      return
    }

    const submittedProduct = offer.product_name === 'Other Products'
      ? customProduct.trim()
      : offer.product_name

    if (!submittedProduct) {
      setOfferMessage({
        type: 'error',
        text: 'Please enter the product name.'
      })
      return
    }

    setLoadingSubmit(true)

    try {
      const formData = new FormData()

      formData.append('offer_type', offer.offer_type)
      formData.append('product_name', submittedProduct)
      formData.append('quantity', offer.quantity)
      formData.append('price', offer.price)
      formData.append('delivery_location', offer.delivery_location)
      formData.append('terms_accepted', 'true')

      if (attachment) {
        formData.append('attachment', attachment)
      }

      const response = await fetch(`${API}/offers`, {
        method: 'POST',
        credentials: 'same-origin',
        body: formData
      })

      const result = await response.json().catch(() => ({}))

      if (!response.ok) {
        throw new Error(
          result.code === 'DB_NOT_CONFIGURED'
            ? 'The public offers database is not connected.'
            : result.code === 'PUBLIC_OFFER_DATABASE_WRITE_FAILED'
              ? 'The offer could not be saved to the published offers database.'
              : result.error || 'Offer submission failed.'
        )
      }

      setOfferMessage({
        type: 'success',
        text: 'Your offer has been submitted successfully.'
      })

      setOffer(initialOffer)
      setCustomProduct('')
      setAttachment(null)

      const fileInput = document.getElementById('attachment')
      if (fileInput) fileInput.value = ''

      await loadMyOffers()

    } catch (error) {
      setOfferMessage({
        type: 'error',
        text: error.message || 'Unable to submit your offer.'
      })
    } finally {
      setLoadingSubmit(false)
    }
  }

  const submitPublicOffer = async (event) => {
    event.preventDefault()
    setPublicOfferMessage(null)

    if (!publicOffer.terms_accepted) {
      setPublicOfferMessage({
        type: 'error',
        text: 'Please accept the Terms and Conditions before submitting.'
      })
      return
    }

    const submittedProduct = publicOffer.product_name === 'Other Products'
      ? customPublicProduct.trim()
      : publicOffer.product_name

    if (!submittedProduct) {
      setPublicOfferMessage({
        type: 'error',
        text: 'Please enter the product name.'
      })
      return
    }

    if (publicOffer.identity_mode === 'reference') {
      if (!publicOffer.member_reference_no.trim()) {
        setPublicOfferMessage({
          type: 'error',
          text: 'Enter your Member Reference Number.'
        })
        return
      }
    } else {
      const hasContact = publicOffer.email.trim() || publicOffer.whatsapp.trim()

      if (
        !publicOffer.full_name.trim() ||
        !publicOffer.country.trim() ||
        !hasContact
      ) {
        setPublicOfferMessage({
          type: 'error',
          text: 'Complete your identity details and provide either email or WhatsApp.'
        })
        return
      }
    }

    setLoadingPublicSubmit(true)

    try {
      if (!publicSubmissionKey.current) {
        const keyResponse = await fetch(
          `${API}/public-offers/submission-key`,
          { cache: 'no-store', credentials: 'omit' }
        )
        const keyResult = await keyResponse.json().catch(() => ({}))

        if (
          !keyResponse.ok ||
          typeof keyResult.submission_key !== 'string' ||
          !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(keyResult.submission_key)
        ) {
          throw new Error(
            keyResult.error || 'Could not prepare a secure submission. Please try again.'
          )
        }

        publicSubmissionKey.current = keyResult.submission_key
      }

      const response = await fetch(`${API}/public-offers`, {
        method: 'POST',
        credentials: 'omit',
        headers: {
          'Content-Type': 'application/json',
          'Idempotency-Key': publicSubmissionKey.current
        },
        body: JSON.stringify({
          offer_type: publicOffer.offer_type,
          product_name: submittedProduct,
          quantity: publicOffer.quantity,
          price: publicOffer.price,
          delivery_location: publicOffer.delivery_location,
          expiry_days: Number(publicOffer.expiry_days),
          terms_accepted: publicOffer.terms_accepted,
          identity_mode: publicOffer.identity_mode,
          ...(publicOffer.identity_mode === 'reference'
            ? {
                member_reference_no: publicOffer.member_reference_no.trim()
              }
            : {
                full_name: publicOffer.full_name,
                company: publicOffer.company,
                identity_role: publicOffer.identity_role,
                country: publicOffer.country,
                email: publicOffer.email,
                whatsapp: publicOffer.whatsapp
              })
        })
      })

      const result = await response.json().catch(() => ({}))

      if (!response.ok) {
        throw new Error(result.error || 'Offer submission failed.')
      }

      // Member Reference Number: newly issued for new submitters, or the one the returning member used.
      const memberReference = publicOffer.identity_mode === 'new'
        ? result.member_reference_no
        : publicOffer.member_reference_no.trim()

      setPublicOfferMessage({
        type: 'success',
        text: publicOffer.identity_mode === 'new'
          ? 'Submission successful. Your offer has been published. Please keep your Member Reference Number for future offers.'
          : 'Submission successful. Your offer has been published.',
        details: {
          offerReference: result.offer_reference,
          memberReference: memberReference || null,
          issuedAt: result.issued_at,
          expiresAt: result.expires_at
        }
      })
      publicSubmissionKey.current = null
      setPublicOffer(initialPublicOffer)
      setCustomPublicProduct('')
      setSelectedProduct('All')
      await loadOffers(1, 'All')
    } catch (error) {
      setPublicOfferMessage({
        type: 'error',
        text: error.message || 'Unable to submit your offer.'
      })
    } finally {
      setLoadingPublicSubmit(false)
    }
  }

  const copyOfferDetails = async item => {
    try {
      await copyToClipboard(buildOfferDetailsText(item))
      setCopyFeedback({
        reference: item.offer_reference,
        type: 'success',
        text: `Details for ${item.offer_reference} copied to clipboard.`
      })
    } catch (error) {
      setCopyFeedback({
        reference: item.offer_reference,
        type: 'error',
        text: 'Could not copy automatically. Please select the offer row and copy it manually.'
      })
    }
  }

  const filteredOffers = offers

  const selectProduct = (product) => {
    setSelectedProduct(product)
    setCopyFeedback(null)
    loadOffers(1, product)
    document.getElementById('published-offers')?.scrollIntoView({
      behavior: 'smooth',
      block: 'start'
    })
  }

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
            <a href="#about" onClick={closeMenu}>About Red Zorix</a>
            <a href="#products-offers" onClick={closeMenu}>
              Products & Offers
            </a>
            <a
              href="#submit-offer"
              onClick={event => {
                event.preventDefault()
                closeMenu()
                openPublicOfferForm()
              }}
            >
              Submit Your Offer
            </a>
            <a href="#news" onClick={closeMenu}>
              News & Analysis
            </a>
            <a href={ACADEMY_URL} target="_blank" rel="noreferrer">
              Oil Academy
            </a>
            <a href={OILDEXT_URL} target="_blank" rel="noreferrer">
              OILDEXT
            </a>
          </nav>

        </div>
      </header>

      <main>

        {/* HOME */}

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
                <a className="rz-btn rz-btn-gold" href="#products-offers">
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

        {/* ABOUT RED ZORIX */}

        <section className="rz-section rz-section-white" id="about">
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

        {/* PRODUCTS, PUBLISHED OFFERS, SUBMIT OFFER */}

        <section className="rz-section" id="products-offers">
          <div className="rz-container">

            <div className="rz-section-head">
              <div className="rz-kicker">Products & Commercial Exchange</div>
              <h2>Oil Products & Live Commercial Offers</h2>
              <p>
                Select a product to view relevant buying and selling offers.
                Product availability and transaction terms remain subject to verification.
              </p>
            </div>

            <div className="rz-products">
              {productButtons.map(product => (
                <button
                  className="rz-product"
                  key={product}
                  type="button"
                  onClick={() => selectProduct(product)}
                  style={{
                    cursor: 'pointer',
                    border: selectedProduct === product
                      ? '2px solid #c49a45'
                      : undefined,
                    background: selectedProduct === product
                      ? '#f8f3e8'
                      : undefined
                  }}
                >
                  <Droplets size={15} />
                  <span>{product}</span>
                </button>
              ))}
            </div>

            <div className="rz-public-offers-grid">

              {/* 1. PUBLISHED OFFERS (displayed first) */}

              <div className="rz-offers-wrap rz-published-block" id="published-offers">

                <div className="rz-offers-top">
                  <div>
                    <h3>View All Available Oil Seller Offers & Buyer Requests</h3>
                    <p style={{ margin: '5px 0 0', color: '#64748b' }}>
                      {selectedProduct === 'All'
                        ? 'All products'
                        : `Filtered product: ${selectedProduct}`}
                      {' · '}
                      {totalPublicOffers} offer{totalPublicOffers === 1 ? '' : 's'}
                    </p>
                  </div>

                  <div style={{
                    display: 'flex',
                    gap: 8,
                    flexWrap: 'wrap'
                  }}>
                    <button
                      className="rz-btn rz-btn-gold"
                      type="button"
                      onClick={openPublicOfferForm}
                    >
                      Submit Your Offer <Send size={14} />
                    </button>

                    <button
                      className="rz-btn rz-btn-outline"
                      type="button"
                      style={{ color: '#203b5d', borderColor: '#dce3eb' }}
                      onClick={() => {
                        setSelectedProduct('All')
                        setCopyFeedback(null)
                        loadOffers(1, 'All')
                      }}
                    >
                      <Filter size={14} /> All Products
                    </button>

                    <button
                      className="rz-btn rz-btn-outline"
                      type="button"
                      style={{ color: '#203b5d', borderColor: '#dce3eb' }}
                      onClick={() => loadOffers(offerPage, selectedProduct)}
                    >
                      <RefreshCw size={14} /> Refresh
                    </button>
                  </div>
                </div>

                {loadingOffers ? (
                  <div className="rz-loading">Loading offers...</div>
                ) : offersError ? (
                  <div className="rz-empty rz-error" role="alert">
                    {offersError}
                  </div>
                ) : filteredOffers.length === 0 ? (
                  <div className="rz-empty">
                    No published offers are currently available for this selection.
                  </div>
                ) : (
                  <div className="rz-table-scroll">
                    <table className="rz-table rz-offers-table">
                      <thead>
                        <tr>
                          <th>Offer Reference</th>
                          <th>Issue Date</th>
                          <th>Offer Type</th>
                          <th>Product</th>
                          <th>Quantity (MT)</th>
                          <th>Price per MT (USD)</th>
                          <th>Delivery Location</th>
                          <th>Expiry Date</th>
                          <th>Status</th>
                          <th>Actions</th>
                        </tr>
                      </thead>

                      <tbody>
                        {filteredOffers.map(item => (
                          <tr
                            key={item.offer_reference}
                            className={item.status === 'EXPIRED' ? 'rz-row-expired' : ''}
                          >
                            <td><strong>{item.offer_reference}</strong></td>
                            <td>{formatDate(item.issued_at)}</td>
                            <td>
                              <span className="rz-role">
                                {item.role}
                              </span>
                            </td>
                            <td>{item.product_name}</td>
                            <td>{item.quantity}</td>
                            <td>{item.price || 'On request'}</td>
                            <td>{item.delivery_location}</td>
                            <td>{formatDate(item.expires_at)}</td>
                            <td>
                              <span className={`rz-role ${item.status === 'EXPIRED' ? 'rz-expired' : ''}`}>
                                {item.status}
                              </span>
                            </td>
                            <td className="rz-actions-cell">
                              <a
                                className="rz-btn rz-btn-gold rz-small-btn"
                                href={buildWhatsAppInquiryUrl(item.offer_reference)}
                                target="_blank"
                                rel="noreferrer"
                              >
                                <MessageCircle size={14} /> WhatsApp Inquiry
                              </a>

                              <button
                                className="rz-btn rz-btn-outline rz-small-btn"
                                type="button"
                                onClick={() => copyOfferDetails(item)}
                              >
                                <Copy size={14} /> Copy Offer Details
                              </button>

                              {copyFeedback?.reference === item.offer_reference && (
                                <div
                                  className={`rz-copy-feedback ${copyFeedback.type}`}
                                  role="status"
                                >
                                  {copyFeedback.text}
                                </div>
                              )}

                              <details className="rz-offer-details">
                                <summary>View Details</summary>
                                <dl>
                                  <div><dt>Offer Reference</dt><dd>{item.offer_reference}</dd></div>
                                  <div><dt>Offer Type</dt><dd>{item.role}</dd></div>
                                  <div><dt>Product</dt><dd>{item.product_name}</dd></div>
                                  <div><dt>Quantity (MT)</dt><dd>{item.quantity}</dd></div>
                                  <div><dt>Price per MT (USD)</dt><dd>{item.price || 'On request'}</dd></div>
                                  <div><dt>Delivery Location</dt><dd>{item.delivery_location}</dd></div>
                                  <div><dt>Issue Date</dt><dd>{formatDate(item.issued_at)}</dd></div>
                                  <div><dt>Expiry Date</dt><dd>{formatDate(item.expires_at)}</dd></div>
                                  <div><dt>Status</dt><dd>{item.status}</dd></div>
                                </dl>
                              </details>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {totalOfferPages > 1 && !loadingOffers && (
                  <div className="rz-offer-pagination">
                    <span>
                      Page {offerPage} of {totalOfferPages}
                    </span>
                    <div>
                      <button
                        className="rz-btn rz-btn-outline"
                        type="button"
                        disabled={offerPage <= 1}
                        onClick={() => loadOffers(offerPage - 1)}
                      >
                        Previous
                      </button>
                      <button
                        className="rz-btn rz-btn-outline"
                        type="button"
                        disabled={offerPage >= totalOfferPages}
                        onClick={() => loadOffers(offerPage + 1)}
                      >
                        Next
                      </button>
                    </div>
                  </div>
                )}

              </div>

              {/* 2. SUBMIT OFFER (displayed after published offers) */}

              <div className="rz-panel rz-submit-block" id="submit-offer">
              {publicFormOpen ? (
                <>
              <div className="rz-public-form-header">
                <h3>Submit Your Oil Seller Offer or Oil Buyer Request</h3>
                <button
                  className="rz-btn rz-btn-outline"
                  type="button"
                  onClick={() => setPublicFormOpen(false)}
                >
                  Close Form
                </button>
              </div>
              <p>
                Register your identity for your first offer, or enter your
                Member Reference Number if you have registered before.
              </p>

              <form onSubmit={submitPublicOffer}>
                <div className="rz-form-grid">
                  <div className="rz-field">
                    <label htmlFor="public_offer_type">Offer Type *</label>
                    <select
                      id="public_offer_type"
                      name="offer_type"
                      value={publicOffer.offer_type}
                      onChange={updatePublicOffer}
                      required
                    >
                      <option value="Seller Offer">Seller Offer</option>
                      <option value="Buyer Request">Buyer Request</option>
                    </select>
                  </div>

                  <div className="rz-field">
                    <label htmlFor="public_expiry_days">Expiry Period *</label>
                    <select
                      id="public_expiry_days"
                      name="expiry_days"
                      value={publicOffer.expiry_days}
                      onChange={updatePublicOffer}
                      required
                    >
                      {[1, 3, 5, 7, 10, 15].map(days => (
                        <option key={days} value={days}>
                          {days} day{days === 1 ? '' : 's'}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="rz-field">
                    <label htmlFor="public_offer_product">Product *</label>
                    <select
                      id="public_offer_product"
                      name="product_name"
                      value={publicOffer.product_name}
                      onChange={updatePublicOffer}
                      required
                    >
                      {products.map(product => (
                        <option key={product} value={product}>
                          {product}
                        </option>
                      ))}
                    </select>
                  </div>

                  {publicOffer.product_name === 'Other Products' && (
                    <div className="rz-field rz-field-full">
                      <label htmlFor="public_custom_product">
                        Enter Product Name *
                      </label>
                      <input
                        id="public_custom_product"
                        type="text"
                        value={customPublicProduct}
                        onChange={event => setCustomPublicProduct(event.target.value)}
                        maxLength={150}
                        placeholder="Enter the product name"
                        required
                      />
                    </div>
                  )}

                  <div className="rz-field">
                    <label htmlFor="public_offer_quantity">
                      Quantity (MT) *
                    </label>
                    <input
                      id="public_offer_quantity"
                      name="quantity"
                      value={publicOffer.quantity}
                      onChange={updatePublicOffer}
                      maxLength={100}
                      placeholder="e.g. 50,000 MT per month"
                      required
                    />
                  </div>

                  <div className="rz-field">
                    <label htmlFor="public_offer_price">Price per MT (USD)</label>
                    <input
                      id="public_offer_price"
                      name="price"
                      value={publicOffer.price}
                      onChange={updatePublicOffer}
                      maxLength={100}
                      placeholder="Leave blank if available on request"
                    />
                  </div>

                  <div className="rz-field rz-field-full">
                    <label htmlFor="public_delivery_location">
                      Delivery Location *
                    </label>
                    <input
                      id="public_delivery_location"
                      name="delivery_location"
                      value={publicOffer.delivery_location}
                      onChange={updatePublicOffer}
                      maxLength={200}
                      placeholder="Port, city, and country"
                      required
                    />
                  </div>

                  <div className="rz-field rz-field-full">
                    <label htmlFor="public_identity_mode">Submitter Identity *</label>
                    <select
                      id="public_identity_mode"
                      name="identity_mode"
                      value={publicOffer.identity_mode}
                      onChange={updatePublicOffer}
                      required
                    >
                      <option value="new">Register a new identity</option>
                      <option value="reference">I already have a Member Reference Number</option>
                    </select>
                  </div>

                  {publicOffer.identity_mode === 'new' ? (
                    <>
                  <div className="rz-field">
                    <label htmlFor="public_full_name">Full Name *</label>
                    <input
                      id="public_full_name"
                      name="full_name"
                      value={publicOffer.full_name}
                      onChange={updatePublicOffer}
                      autoComplete="name"
                      maxLength={150}
                      required
                    />
                  </div>

                  <div className="rz-field">
                    <label htmlFor="public_company">Company</label>
                    <input
                      id="public_company"
                      name="company"
                      value={publicOffer.company}
                      onChange={updatePublicOffer}
                      autoComplete="organization"
                      maxLength={150}
                    />
                  </div>

                  <div className="rz-field">
                    <label htmlFor="public_identity_role">Your Role *</label>
                    <select
                      id="public_identity_role"
                      name="identity_role"
                      value={publicOffer.identity_role}
                      onChange={updatePublicOffer}
                      required
                    >
                      <option value="Buyer">Buyer</option>
                      <option value="Seller">Seller</option>
                      <option value="Broker">Broker</option>
                    </select>
                  </div>

                  <div className="rz-field">
                    <label htmlFor="public_country">Country *</label>
                    <input
                      id="public_country"
                      name="country"
                      value={publicOffer.country}
                      onChange={updatePublicOffer}
                      autoComplete="country-name"
                      maxLength={100}
                      required
                    />
                  </div>

                  <div className="rz-field">
                    <label htmlFor="public_email">Business Email</label>
                    <input
                      id="public_email"
                      name="email"
                      type="email"
                      value={publicOffer.email}
                      onChange={updatePublicOffer}
                      autoComplete="email"
                      maxLength={254}
                    />
                  </div>

                  <div className="rz-field">
                    <label htmlFor="public_whatsapp">WhatsApp</label>
                    <input
                      id="public_whatsapp"
                      name="whatsapp"
                      type="tel"
                      value={publicOffer.whatsapp}
                      onChange={updatePublicOffer}
                      placeholder="+971..."
                      maxLength={40}
                    />
                  </div>
                    </>
                  ) : (
                    <div className="rz-field rz-field-full">
                      <label htmlFor="public_member_reference_no">
                        Member Reference Number *
                      </label>
                      <input
                        id="public_member_reference_no"
                        name="member_reference_no"
                        value={publicOffer.member_reference_no}
                        onChange={updatePublicOffer}
                        maxLength={100}
                        required
                      />
                      <small>
                        Enter the reference issued when you registered your
                        identity. No login or contact details are needed.
                      </small>
                    </div>
                  )}

                  <div className="rz-field rz-field-full">
                    <label className="rz-terms">
                      <input
                        type="checkbox"
                        name="terms_accepted"
                        checked={publicOffer.terms_accepted}
                        onChange={updatePublicOffer}
                        required
                      />
                      <span>
                        I confirm that the information submitted is accurate
                        to the best of my knowledge and accept the Terms and
                        Conditions and Important Notice below.
                      </span>
                    </label>
                  </div>

                  <div className="rz-field rz-field-full">
                    <button
                      className="rz-btn rz-btn-gold rz-submit"
                      type="submit"
                      disabled={loadingPublicSubmit}
                    >
                      {loadingPublicSubmit
                        ? 'Submitting...'
                        : <>Submit Your Offer <Send size={15} /></>}
                    </button>
                  </div>
                </div>

                {publicOfferMessage && (
                  <div
                    className={`rz-message ${
                      publicOfferMessage.type === 'success'
                        ? 'rz-success'
                        : 'rz-error'
                    }`}
                    role="status"
                  >
                    <div>{publicOfferMessage.text}</div>

                    {publicOfferMessage.details && (
                      <div className="rz-success-summary">
                        <div>
                          <span>Offer Reference</span>
                          <strong>{publicOfferMessage.details.offerReference}</strong>
                        </div>

                        {publicOfferMessage.details.memberReference && (
                          <div className="rz-member-ref">
                            <span>Member Reference Number</span>
                            <strong>{publicOfferMessage.details.memberReference}</strong>
                          </div>
                        )}

                        <div>
                          <span>Issue Date</span>
                          <strong>{formatDate(publicOfferMessage.details.issuedAt)}</strong>
                        </div>

                        <div>
                          <span>Expiry Date</span>
                          <strong>{formatDate(publicOfferMessage.details.expiresAt)}</strong>
                        </div>

                        <p className="rz-thanks">
                          Thank you for your connection and trust.
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </form>
                </>
              ) : (
                <div className="rz-public-form-closed">
                  <h3>Submit Your Oil Seller Offer or Oil Buyer Request</h3>
                  <p>
                    Register your identity for your first offer or use your
                    Member Reference Number for future submissions. Login is
                    optional for public offer submissions.
                  </p>
                  <button
                    className="rz-btn rz-btn-gold"
                    type="button"
                    onClick={openPublicOfferForm}
                  >
                    Open Offer Form <Send size={14} />
                  </button>
                  <a className="rz-btn rz-btn-outline" href="#member-account">
                    Login / Register
                  </a>
                </div>
              )}
              </div>
            </div>

            <div style={{ height: 28 }} />

            {/* 3. IMPORTANT NOTICE (after Submit Offer, before Member Account) */}

            <div className="rz-disclaimer rz-notice-block" id="public-offer-terms">
              <strong>Important Notice:</strong> Offers and information
              submitted by users are provided by the submitters. Publication
              on this website does not mean that RED ZORIX OIL TRADING LLC
              has independently verified, approved or guaranteed the identity,
              authority, product, availability, title, financial capacity or
              performance of any party. All parties must conduct their own
              due diligence and agree transaction terms directly in properly
              executed documents. Do not rely on an online offer as proof
              of product or funds.

              <ul className="rz-notice-list">
                <li>Offers are submitted by independent third parties.</li>
                <li>
                  RED ZORIX does not independently verify or guarantee every
                  submitted offer, product, supplier, buyer, or transaction.
                </li>
                <li>Publication does not constitute endorsement or verification.</li>
                <li>
                  Users must conduct their own due diligence before entering
                  any transaction.
                </li>
                <li>
                  RED ZORIX is not responsible for false statements or
                  inaccurate information submitted by third parties.
                </li>
              </ul>
            </div>

            <div style={{ height: 24 }} />

            {/* 4. LOGIN / MEMBER ACCOUNT */}

            <div className="rz-panel rz-member-block" id="member-account">
              <h3>RED ZORIX Member Account</h3>

              <p>
                Register once to receive your permanent User ID.
                Use your User ID and password for future access and offer submissions.
              </p>

              {checkingSession ? (
                <div className="rz-loading">Checking account session...</div>
              ) : user ? (

                <div>
                  <div style={{
                    padding: 18,
                    background: '#f4f7fa',
                    borderRadius: 8,
                    marginBottom: 20
                  }}>
                    <h3>Welcome, {user.full_name}</h3>

                    <p>
                      <strong>Your User ID:</strong> {user.user_id}
                    </p>

                    <p>
                      <strong>Account Role:</strong> {user.role}
                    </p>

                    <p>
                      <strong>Company:</strong> {user.company || 'Not provided'}
                    </p>

                    <p style={{ color: '#64748b', fontSize: 13 }}>
                      Your account details are private and are not displayed
                      in the public offers table.
                    </p>

                    <button
                      className="rz-btn rz-btn-outline"
                      type="button"
                      onClick={logoutUser}
                    >
                      <LogOut size={15} /> Log Out
                    </button>
                  </div>

                  <h3>My Submitted Offers</h3>

                  {loadingMyOffers ? (
                    <div className="rz-loading">Loading your offers...</div>
                  ) : myOffers.length === 0 ? (
                    <div className="rz-empty">
                      You have not submitted any offers yet.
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
                            <th>Location</th>
                            <th>Attachment</th>
                          </tr>
                        </thead>
                        <tbody>
                          {myOffers.map((item, index) => (
                            <tr key={item.id || index}>
                              <td>{item.role}</td>
                              <td>{item.product_name}</td>
                              <td>{item.quantity}</td>
                              <td>{item.price || 'On request'}</td>
                              <td>{item.delivery_location}</td>
                              <td>
                                {item.has_attachment ? 'Received privately' : '—'}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

              ) : (

                <div>
                  <div style={{
                    display: 'flex',
                    gap: 10,
                    flexWrap: 'wrap',
                    marginBottom: 20
                  }}>
                    <button
                      type="button"
                      className="rz-btn rz-btn-outline"
                      onClick={() => {
                        setAuthMode('login')
                        setAuthMessage(null)
                      }}
                    >
                      <LogIn size={15} /> Login
                    </button>

                    <button
                      type="button"
                      className="rz-btn rz-btn-gold"
                      onClick={() => {
                        setAuthMode('register')
                        setAuthMessage(null)
                      }}
                    >
                      <UserPlus size={15} /> Register
                    </button>
                  </div>

                  {authMode === 'login' ? (

                    <form onSubmit={loginUser}>
                      <h3>Member Login</h3>

                      <div className="rz-form-grid">
                        <div className="rz-field">
                          <label htmlFor="login_user_id">User ID *</label>
                          <input
                            id="login_user_id"
                            name="user_id"
                            value={login.user_id}
                            onChange={updateLogin}
                            placeholder="Example: A1234"
                            required
                          />
                        </div>

                        <div className="rz-field">
                          <label htmlFor="login_password">Password *</label>
                          <input
                            id="login_password"
                            name="password"
                            type="password"
                            value={login.password}
                            onChange={updateLogin}
                            autoComplete="current-password"
                            required
                          />
                        </div>

                        <div className="rz-field rz-field-full">
                          <button
                            className="rz-btn rz-btn-gold"
                            type="submit"
                          >
                            <LogIn size={15} /> Login to Account
                          </button>
                        </div>
                      </div>
                    </form>

                  ) : (

                    <form onSubmit={registerUser}>
                      <h3>One-Time Registration</h3>

                      <div className="rz-form-grid">

                        <div className="rz-field">
                          <label htmlFor="reg_full_name">Full Name *</label>
                          <input
                            id="reg_full_name"
                            name="full_name"
                            value={registration.full_name}
                            onChange={updateRegistration}
                            autoComplete="name"
                            required
                          />
                        </div>

                        <div className="rz-field">
                          <label htmlFor="reg_company">Company</label>
                          <input
                            id="reg_company"
                            name="company"
                            value={registration.company}
                            onChange={updateRegistration}
                            autoComplete="organization"
                          />
                        </div>

                        <div className="rz-field">
                          <label htmlFor="reg_role">Account Role *</label>
                          <select
                            id="reg_role"
                            name="role"
                            value={registration.role}
                            onChange={updateRegistration}
                            required
                          >
                            <option value="Buyer">Buyer</option>
                            <option value="Seller">Seller</option>
                            <option value="Broker">Broker</option>
                          </select>
                        </div>

                        <div className="rz-field">
                          <label htmlFor="reg_country">Country *</label>
                          <input
                            id="reg_country"
                            name="country"
                            value={registration.country}
                            onChange={updateRegistration}
                            autoComplete="country-name"
                            required
                          />
                        </div>

                        <div className="rz-field">
                          <label htmlFor="reg_email">Business Email *</label>
                          <input
                            id="reg_email"
                            name="email"
                            type="email"
                            value={registration.email}
                            onChange={updateRegistration}
                            autoComplete="email"
                            required
                          />
                        </div>

                        <div className="rz-field">
                          <label htmlFor="reg_whatsapp">WhatsApp *</label>
                          <input
                            id="reg_whatsapp"
                            name="whatsapp"
                            type="tel"
                            value={registration.whatsapp}
                            onChange={updateRegistration}
                            placeholder="+971..."
                            required
                          />
                        </div>

                        <div className="rz-field rz-field-full">
                          <label htmlFor="reg_password">
                            Create Password * (minimum 6 characters)
                          </label>
                          <input
                            id="reg_password"
                            name="password"
                            type="password"
                            value={registration.password}
                            onChange={updateRegistration}
                            autoComplete="new-password"
                            minLength={6}
                            maxLength={128}
                            required
                          />
                        </div>

                        <div className="rz-field rz-field-full">
                          <button
                            className="rz-btn rz-btn-gold"
                            type="submit"
                          >
                            <UserPlus size={15} /> Create Member Account
                          </button>
                        </div>

                      </div>
                    </form>
                  )}

                  {authMessage && (
                    <div
                      className={`rz-message ${
                        authMessage.type === 'success'
                          ? 'rz-success'
                          : 'rz-error'
                      }`}
                      role="status"
                    >
                      {authMessage.text}
                    </div>
                  )}
                </div>
              )}
            </div>

            <div style={{ height: 24 }} />

            {/* LEGACY MEMBER SUBMISSION */}

            <div className="rz-panel" id="legacy-submit-offer">
              <h3>Member Offer Submission (Legacy)</h3>
              <p>
                This existing member form remains separate from public offers.
                Submissions here are not shown in Published Offers.
              </p>

              {!user ? (
                <div className="rz-empty">
                  Please register or log in to submit a commercial offer.
                </div>
              ) : (
                <>
                  <p>
                    Your account role and offer type are separate.
                    You may submit multiple offers using your account.
                  </p>

                  <form onSubmit={submitOffer}>
                    <div className="rz-form-grid">

                      <div className="rz-field">
                        <label htmlFor="offer_type">Offer Type *</label>
                        <select
                          id="offer_type"
                          name="offer_type"
                          value={offer.offer_type}
                          onChange={updateOffer}
                          required
                        >
                          <option value="Seller Offer">Seller Offer</option>
                          <option value="Buyer Request">Buyer Request</option>
                        </select>
                      </div>

                   <div className="rz-field">
  <label htmlFor="offer_product">Product *</label>
  <select
    id="offer_product"
    name="product_name"
    value={offer.product_name}
    onChange={updateOffer}
    required
  >
    {products.map(product => (
      <option key={product} value={product}>
        {product}
      </option>
    ))}
  </select>
</div>

{offer.product_name === 'Other Products' && (
  <div className="rz-field rz-field-full">
    <label htmlFor="custom_product">Enter Product Name *</label>
    <input
      id="custom_product"
      type="text"
      value={customProduct}
      onChange={event => setCustomProduct(event.target.value)}
      placeholder="Enter the product name"
      required
    />
  </div>
)}

<div className="rz-field">
  <label htmlFor="offer_quantity">
    Quantity / Volume *
  </label>
  <input
    id="offer_quantity"
    name="quantity"
    value={offer.quantity}
    onChange={updateOffer}
    placeholder="e.g. 50,000 MT per month"
    required
  />
</div>

                      <div className="rz-field rz-field-full">
                        <label htmlFor="attachment">
                          Supporting Document (Optional)
                        </label>
                        <input
                          id="attachment"
                          type="file"
                          accept=".pdf,.jpg,.jpeg,.png,.webp,application/pdf,image/jpeg,image/png,image/webp"
                          onChange={event => {
                            setAttachment(
                              event.target.files?.[0] || null
                            )
                          }}
                        />
                        <small>
                          Accepted formats: PDF, JPG, JPEG, PNG and WEBP.
                          Maximum size: 10 MB. Files are private and are not
                          displayed in public offers.
                        </small>
                      </div>

                      <div className="rz-field rz-field-full">
                        <label className="rz-terms">
                          <input
                            type="checkbox"
                            name="terms_accepted"
                            checked={offer.terms_accepted}
                            onChange={updateOffer}
                            required
                          />
                          <span>
                            I confirm that the information submitted is
                            accurate to the best of my knowledge and I accept
                            the disclaimer below.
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

                    {offerMessage && (
                      <div
                        className={`rz-message ${
                          offerMessage.type === 'success'
                            ? 'rz-success'
                            : 'rz-error'
                        }`}
                        role="status"
                      >
                        {offerMessage.text}
                      </div>
                    )}
                  </form>
                </>
              )}
            </div>

          </div>
        </section>

        {/* NEWS AND ANALYSIS */}

        <section className="rz-section rz-section-white" id="news">
          <div className="rz-container">

            <div className="rz-section-head">
              <div className="rz-kicker">Oil Market Intelligence</div>
              <h2>Oil Market News & Analysis</h2>
              <p>
                Market developments, oil industry information and
                commercial analysis for international oil market participants.
              </p>
            </div>

            <div className="rz-panel">
              <h3>Market News & Commercial Analysis</h3>

              <p>
                This section is reserved for oil market news, market
                developments, supply and demand information, price-related
                developments and independent commercial analysis.
              </p>

              <p>
                News reports and Red Zorix analysis will be presented
                separately so that sourced information is not confused
                with our own commercial assessment.
              </p>

              <p>
                Market analysis is informational and does not constitute
                a guaranteed price forecast or investment recommendation.
              </p>
            </div>

          </div>
        </section>

        {/* SERVICES */}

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

        {/* PARTNER PLATFORMS */}

        <section className="rz-section rz-section-white" id="platforms">
          <div className="rz-container">

            <div className="rz-section-head">
              <div className="rz-kicker">Our Platforms</div>
              <h2>RED ZORIX Digital Platforms</h2>
              <p>
                Dedicated platforms for oil trading education and
                international oil market connections.
              </p>
            </div>

            <div className="rz-services-grid">

              <div className="rz-service-card">
                <div className="rz-service-icon">
                  <FileText size={25} />
                </div>
                <h3>RED ZORIX OIL ACADEMY</h3>
                <p>
                  Practical international oil and energy trading education.
                </p>
                <a
                  className="rz-btn rz-btn-gold"
                  href={ACADEMY_URL}
                  target="_blank"
                  rel="noreferrer"
                >
                  Visit Oil Academy <ArrowRight size={15} />
                </a>
              </div>

              <div className="rz-service-card">
                <div className="rz-service-icon">
                  <Globe2 size={25} />
                </div>
                <h3>OILDEXT</h3>
                <p>
                  A dedicated platform for oil market buyers,
                  sellers and intermediaries.
                </p>
                <a
                  className="rz-btn rz-btn-gold"
                  href={OILDEXT_URL}
                  target="_blank"
                  rel="noreferrer"
                >
                  Visit OILDEXT <ArrowRight size={15} />
                </a>
              </div>

            </div>
          </div>
        </section>

        {/* CONTACT */}

        <section className="rz-section" id="contact">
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
                    <span>
                      Ontario Tower, Business Bay, Dubai,
                      United Arab Emirates
                    </span>
                  </div>
                </div>

                <div className="rz-contact-item">
                  <Globe2 size={20} />
                  <div>
                    <strong>Website</strong>
                    <a
                      href="https://redzorix.com"
                      target="_blank"
                      rel="noreferrer"
                    >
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
                    <strong>Office</strong>
                    <span>+971 4 321 9598</span>
                  </div>
                </div>

                <div className="rz-contact-item">
                  <MessageCircle size={20} />
                  <div>
                    <strong>Personal WhatsApp</strong>
                    <span>{PERSONAL_WHATSAPP_DISPLAY}</span>
                  </div>
                </div>

                <div className="rz-contact-item">
                  <MessageCircle size={20} />
                  <div>
                    <strong>RED ZORIX Company WhatsApp</strong>
                    <span>{COMPANY_WHATSAPP_DISPLAY}</span>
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

            <div className="rz-site-link">
              <Globe2 size={18} />
              <a href={REDZORIX_SITE_URL} target="_blank" rel="noreferrer">
                {REDZORIX_SITE_URL}
              </a>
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
            <a href="#about">About Red Zorix</a>
            <a href="#products-offers">Products & Offers</a>
            <a href="#news">News & Analysis</a>
            <a href={ACADEMY_URL} target="_blank" rel="noreferrer">
              Oil Academy
            </a>
            <a href={OILDEXT_URL} target="_blank" rel="noreferrer">
              OILDEXT
            </a>
            <a href="#contact">Contact</a>
          </div>

          <div className="rz-footer-bottom">
            <span>
              © {new Date().getFullYear()} RED ZORIX OIL TRADING LLC.
              All rights reserved.
            </span>
            <a
              href="https://redzorix.com"
              target="_blank"
              rel="noreferrer"
            >
              redzorix.com
            </a>
          </div>

        </div>
      </footer>

    </div>
  )
}

export default App
