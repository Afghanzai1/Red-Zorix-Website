

import React, { useEffect, useRef, useState } from 'react'
import {
  Instagram,
  Linkedin,
  Facebook,
  Twitter,
  Music,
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
  MessageCircle,
  FileDown,
  MapPin
} from 'lucide-react'

const API = '/api'

const ACADEMY_URL = 'https://rzoilacademy.store'
const OILDEXT_URL = 'https://oildext.online'
const REDZORIX_ONLINE_URL = 'https://redzorix.com'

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
  trade_terms: '',
  payment_method: '',
  penalty_guarantee: '',
  penalty_guarantee_timing: '',
  identity_mode: 'new',
  full_name: '',
  company: '',
  identity_role: 'Buyer',
  country: '',
  email: '',
  website: '',
  website_2: '',
  capacity: '',
  whatsapp_country: '+971',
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

// Uses the original RED ZORIX-branded A4 PDF generator (logo, company details and offer data).
const downloadOfferPdfFile = async offer => {
  const { downloadOfferPdf } = await import('./offerPdf.js')
  await downloadOfferPdf(offer)
}

const offerPdfFromListItem = item => ({
  offerReference: item.offer_reference,
  offerType: item.role,
  product: item.product_name,
  quantity: item.quantity,
  price: item.price,
  location: item.delivery_location,
  tradeTerms: item.trade_terms,
  paymentMethod: item.payment_method,
  penaltyGuarantee: item.penalty_guarantee,
  issuedAt: item.issued_at,
  expiresAt: item.expires_at,
  status: item.status
})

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

const COMPANY_EMAIL = 'info@redzorix.com'
const COMPANY_WEBSITE = 'https://redzorix.com'
const COMPANY_LOGO_URL = 'https://raw.githubusercontent.com/Afghanzai1/Red-Zorix-Website/main/IMG_3790.jpeg'

// Cloudflare Turnstile site key (public). Leave empty to keep the offer form without the check.
const TURNSTILE_SITE_KEY = ''

// Full offer content plus company identity, so a copied or forwarded confirmation is self-explanatory.
const buildConfirmationText = details => [
  'RED ZORIX OIL TRADING LLC',
  'ENERGY · TRADE · PARTNERSHIP',
  `Website: ${COMPANY_WEBSITE}`,
  `Email: ${COMPANY_EMAIL}`,
  `WhatsApp: ${COMPANY_WHATSAPP_DISPLAY}`,
  `Logo: ${COMPANY_LOGO_URL}`,
  '',
  'OFFER CONFIRMATION',
  `Offer Reference: ${details.offerReference}`,
  ...(details.memberReference ? [`Member Reference Number: ${details.memberReference}`] : []),
  `Offer Type: ${details.offerType}`,
  `Product: ${details.product}`,
  `Quantity (MT): ${details.quantity}`,
  `Price per MT (USD): ${details.price || 'On request'}`,
  `Delivery Location: ${details.location}`,
  `Issue Date: ${formatDate(details.issuedAt)}`,
  `Expiry Date: ${formatDate(details.expiresAt)}`,
  '',
  'Thank you for your connection and trust.'
].join('\n')

const WHATSAPP_COUNTRY_CODES = [
  { code: '+971', label: 'UAE +971' },
  { code: '+93', label: 'Afghanistan +93' },
  { code: '+98', label: 'Iran +98' },
  { code: '+92', label: 'Pakistan +92' },
  { code: '+966', label: 'Saudi Arabia +966' },
  { code: '+974', label: 'Qatar +974' },
  { code: '+965', label: 'Kuwait +965' },
  { code: '+968', label: 'Oman +968' },
  { code: '+973', label: 'Bahrain +973' },
  { code: '+90', label: 'Turkey +90' },
  { code: '+91', label: 'India +91' },
  { code: '+44', label: 'United Kingdom +44' },
  { code: '+1', label: 'USA / Canada +1' },
  { code: '+86', label: 'China +86' }
]

// Joins the chosen country code with the local number, dropping spaces and a leading trunk zero (e.g. 058...).
const whatsappWithCountryCode = form => {
  const local = form.whatsapp.replace(/\D/g, '').replace(/^0+/, '')
  return local ? `${form.whatsapp_country}${local}` : ''
}

// Turns the CSV export into tab-separated text, so it pastes into a spreadsheet as a table.
const csvToTsv = csvText => csvText
  .replace(/^﻿/, '')
  .trim()
  .split(/\r?\n/)
  .map(line => {
    const cells = []
    let cell = ''
    let quoted = false

    for (let index = 0; index < line.length; index += 1) {
      const character = line[index]

      if (quoted) {
        if (character === '"' && line[index + 1] === '"') {
          cell += '"'
          index += 1
        } else if (character === '"') {
          quoted = false
        } else {
          cell += character
        }
      } else if (character === '"') {
        quoted = true
      } else if (character === ',') {
        cells.push(cell)
        cell = ''
      } else {
        cell += character
      }
    }

    cells.push(cell)
    return cells.join('\t')
  })
  .join('\n')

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

function TradingViewChart() {
  const ref = useRef(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return undefined
    el.innerHTML = ''

    const container = document.createElement('div')
    container.className = 'tradingview-widget-container'

    const widget = document.createElement('div')
    widget.className = 'tradingview-widget-container__widget'
    container.appendChild(widget)

    const script = document.createElement('script')
    script.type = 'text/javascript'
    script.async = true
    script.src = 'https://s3.tradingview.com/external-embedding/embed-widget-advanced-chart.js'
    script.innerHTML = JSON.stringify({
      symbol: 'TVC:UKOIL',
      interval: 'D',
      width: '100%',
      height: 400,
      theme: 'light',
      style: '1',
      locale: 'en',
      allow_symbol_change: true,
    })
    container.appendChild(script)
    el.appendChild(container)

    return () => {
      el.innerHTML = ''
    }
  }, [])

  return <div ref={ref} className="rz-chart-wrap" />
}

const SUPABASE_URL = 'https://fbimlpvkgtgpuudwxype.supabase.co'
const SUPABASE_KEY = 'sb_publishable_Mvff6H_uf0YjuOur0SjqpQ_jp_wjfvS'
const PDF_BASE = 'https://raw.githubusercontent.com/Afghanzai1/Red-Zorix-Website/main/'
const PDF_LIB_URL = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js'
const PDF_WORKER_URL = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js'

let pdfLibPromise = null
function loadPdfLib() {
  if (window.pdfjsLib) return Promise.resolve(window.pdfjsLib)
  if (!pdfLibPromise) {
    pdfLibPromise = new Promise((resolve, reject) => {
      const script = document.createElement('script')
      script.src = PDF_LIB_URL
      script.onload = () => {
        window.pdfjsLib.GlobalWorkerOptions.workerSrc = PDF_WORKER_URL
        resolve(window.pdfjsLib)
      }
      script.onerror = () => reject(new Error('pdf.js failed to load'))
      document.head.appendChild(script)
    })
  }
  return pdfLibPromise
}

function PdfViewer({ title, file, onClose }) {
  const containerRef = useRef(null)
  const [status, setStatus] = useState('loading')

  useEffect(() => {
    let cancelled = false
    setStatus('loading')
    loadPdfLib()
      .then(async (lib) => {
        const pdf = await lib.getDocument(PDF_BASE + file).promise
        const container = containerRef.current
        if (!container || cancelled) return
        container.innerHTML = ''
        const dpr = window.devicePixelRatio || 1
        const width = Math.max(260, Math.min(container.clientWidth - 16, 900))
        for (let n = 1; n <= pdf.numPages; n++) {
          if (cancelled) return
          const page = await pdf.getPage(n)
          const base = page.getViewport({ scale: 1 })
          const viewport = page.getViewport({ scale: (width / base.width) * dpr })
          const canvas = document.createElement('canvas')
          canvas.width = viewport.width
          canvas.height = viewport.height
          canvas.style.width = width + 'px'
          canvas.style.height = viewport.height / dpr + 'px'
          canvas.style.display = 'block'
          canvas.style.margin = '0 auto 12px'
          canvas.style.background = '#ffffff'
          container.appendChild(canvas)
          await page.render({ canvasContext: canvas.getContext('2d'), viewport }).promise
        }
        if (!cancelled) setStatus('ready')
      })
      .catch(() => {
        if (!cancelled) setStatus('error')
      })
    return () => {
      cancelled = true
    }
  }, [file])

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      style={{
        position: 'fixed', top: 0, right: 0, bottom: 0, left: 0, zIndex: 1000,
        background: 'rgba(8, 20, 35, 0.94)', display: 'flex', flexDirection: 'column',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, padding: '12px 16px', color: '#ffffff' }}>
        <strong style={{ fontSize: 16 }}>{title}</strong>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          style={{ background: '#e1c48b', color: '#10243a', border: 'none', borderRadius: 8, padding: '8px 14px', cursor: 'pointer', fontWeight: 600 }}
        >
          Close ✕
        </button>
      </div>
      <div style={{ flex: 1, overflowY: 'auto', WebkitOverflowScrolling: 'touch', padding: '8px 8px 24px' }}>
        {status === 'loading' && <p style={{ color: '#ffffff', textAlign: 'center' }}>Loading document…</p>}
        {status === 'error' && <p style={{ color: '#ffffff', textAlign: 'center' }}>This document could not be loaded. Please try again later.</p>}
        <div ref={containerRef} />
      </div>
    </div>
  )
}

const NEWS_URL = 'https://news.redzorix.com'

function HomeNewsStrip() {
  const [items, setItems] = useState([])

  useEffect(() => {
    let cancelled = false
    fetch(`${SUPABASE_URL}/rest/v1/posts?select=id,kind,title,created_at&order=created_at.desc&limit=3`, {
      headers: { apikey: SUPABASE_KEY },
    })
      .then(res => (res.ok ? res.json() : []))
      .then(data => {
        if (!cancelled) setItems(Array.isArray(data) ? data : [])
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [])

  return (
    <div className="rz-panel rz-home-news">
          <div className="rz-home-news-head">
            <h3>Latest Oil Market Updates</h3>
            <a href={NEWS_URL} target="_blank" rel="noopener noreferrer">All news ↗</a>
          </div>
          {items.length === 0 ? (
            <p className="rz-home-news-empty">No updates yet.</p>
          ) : (
            <ul className="rz-home-news-list">
              {items.map(item => (
                <li key={item.id}>
                  <span className="rz-home-news-tag">{item.kind}</span>
                  <a href={NEWS_URL} target="_blank" rel="noopener noreferrer">{item.title}</a>
                </li>
              ))}
            </ul>
          )}
    </div>
  )
}

function App() {
  const [offers, setOffers] = useState([])
  const [loadingOffers, setLoadingOffers] = useState(true)
  const [offersError, setOffersError] = useState('')
  const [offerPage, setOfferPage] = useState(1)
  const [totalOfferPages, setTotalOfferPages] = useState(0)
  const [totalPublicOffers, setTotalPublicOffers] = useState(0)
  const [totalSubmittedOffers, setTotalSubmittedOffers] = useState(0)
  const [totalActiveOffers, setTotalActiveOffers] = useState(0)
  const [loadingSubmit, setLoadingSubmit] = useState(false)
  const [loadingPublicSubmit, setLoadingPublicSubmit] = useState(false)
  const [publicFormOpen, setPublicFormOpen] = useState(false)
  const [turnstileToken, setTurnstileToken] = useState('')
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
  const [confirmationCopied, setConfirmationCopied] = useState(false)
  const publicSubmissionKey = useRef(null)

  const [authMode, setAuthMode] = useState('login')
  const [selectedProduct, setSelectedProduct] = useState('All')
  const [subscribeEmail, setSubscribeEmail] = useState('')
  const [subscribeConsent, setSubscribeConsent] = useState(false)
  const [subscribing, setSubscribing] = useState(false)
  const [subscribeMessage, setSubscribeMessage] = useState(null)
  const [myOffers, setMyOffers] = useState([])
  const [loadingMyOffers, setLoadingMyOffers] = useState(false)

  const [showAboutUs, setShowAboutUs] = useState(false)
  const [pdfView, setPdfView] = useState(null)

  const closeMenu = () => {
    setMobileMenuOpen(false)
    setShowAboutUs(false)
  }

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

  // Renders the Turnstile check on the offer form. Does nothing until TURNSTILE_SITE_KEY is set.
  useEffect(() => {
    if (!TURNSTILE_SITE_KEY || !publicFormOpen) return undefined

    const renderWidget = () => {
      const target = document.getElementById('rz-turnstile')
      if (!target || !window.turnstile || target.childElementCount > 0) return

      window.turnstile.render(target, {
        sitekey: TURNSTILE_SITE_KEY,
        callback: token => setTurnstileToken(token),
        'expired-callback': () => setTurnstileToken(''),
        'error-callback': () => setTurnstileToken('')
      })
    }

    if (window.turnstile) {
      renderWidget()
      return undefined
    }

    let script = document.querySelector('script[data-turnstile]')
    if (!script) {
      script = document.createElement('script')
      script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
      script.async = true
      script.dataset.turnstile = 'true'
      document.head.appendChild(script)
    }

    script.addEventListener('load', renderWidget)
    return () => script.removeEventListener('load', renderWidget)
  }, [publicFormOpen])

  const offersCsvUrl = () => {
    const params = new URLSearchParams()
    if (selectedProduct !== 'All') params.set('product', selectedProduct)
    return `${API}/public-offers/export.csv?${params}`
  }

  // Copies all active offers (for the selected product) as a table that pastes into Excel or Google Sheets.
  const copyOffersTable = async () => {
    try {
      const response = await fetch(offersCsvUrl(), { cache: 'no-store', credentials: 'omit' })
      if (!response.ok) throw new Error('Could not load the offers table.')
      await copyToClipboard(csvToTsv(await response.text()))
      setCopyFeedback({
        reference: 'table',
        type: 'success',
        text: 'The offers table was copied. Paste it into Excel or Google Sheets.'
      })
    } catch (error) {
      setCopyFeedback({ reference: 'table', type: 'error', text: error.message })
    }
  }

  const subscribeToDigest = async event => {
    event.preventDefault()
    setSubscribeMessage(null)
    setSubscribing(true)

    try {
      const response = await fetch(`${API}/public-offers/subscribe`, {
        method: 'POST',
        credentials: 'omit',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: subscribeEmail, consent: subscribeConsent })
      })
      const result = await response.json().catch(() => ({}))

      if (!response.ok) throw new Error(result.error || 'Subscription failed.')

      setSubscribeMessage({ type: 'success', text: result.message })
      setSubscribeEmail('')
      setSubscribeConsent(false)
    } catch (error) {
      setSubscribeMessage({ type: 'error', text: error.message || 'Subscription failed.' })
    } finally {
      setSubscribing(false)
    }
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
        !Number.isInteger(data.total_offers) ||
        !Number.isInteger(data.total_received) ||
        !Number.isInteger(data.active_published_offers)
      ) {
        throw new Error('The published offers response was invalid.')
      }
      setOffers(data.offers)
      setOfferPage(data.page)
      setTotalOfferPages(data.total_pages)
      setTotalPublicOffers(data.total_offers)
      setTotalSubmittedOffers(data.total_received)
      setTotalActiveOffers(data.active_published_offers)
    } catch (error) {
      setOffers([])
      setTotalOfferPages(0)
      setTotalPublicOffers(0)
      setTotalSubmittedOffers(0)
      setTotalActiveOffers(0)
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

    if (TURNSTILE_SITE_KEY && !turnstileToken) {
      setPublicOfferMessage({
        type: 'error',
        text: 'Please complete the verification check before submitting.'
      })
      return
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
          trade_terms: publicOffer.trade_terms,
          payment_method: publicOffer.payment_method,
          penalty_guarantee: publicOffer.penalty_guarantee,
          penalty_guarantee_timing: publicOffer.penalty_guarantee_timing,
          expiry_days: Number(publicOffer.expiry_days),
          turnstile_token: turnstileToken,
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
                website: publicOffer.website.trim(),
                website_2: publicOffer.website_2.trim(),
                capacity: publicOffer.capacity,
                whatsapp: whatsappWithCountryCode(publicOffer)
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
        : publicOffer.member_reference_no.trim().toUpperCase()

      setConfirmationCopied(false)
      setPublicOfferMessage({
        type: 'success',
        text: publicOffer.identity_mode === 'new'
          ? 'Submission successful. Your offer has been published. Please keep your Member Reference Number for future offers.'
          : 'Submission successful. Your offer has been published.',
        details: {
          offerReference: result.offer_reference,
          memberReference: memberReference || null,
          issuedAt: result.issued_at,
          expiresAt: result.expires_at,
          offerType: publicOffer.offer_type,
          product: submittedProduct,
          quantity: publicOffer.quantity,
          price: publicOffer.price,
          location: publicOffer.delivery_location,
          tradeTerms: publicOffer.trade_terms,
          paymentMethod: publicOffer.payment_method,
          penaltyGuarantee: publicOffer.penalty_guarantee,
          penaltyGuaranteeTiming: publicOffer.penalty_guarantee_timing,
          status: 'PUBLISHED'
        }
      })
      publicSubmissionKey.current = null
      setTurnstileToken('')
      window.turnstile?.reset?.()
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

  const copyConfirmation = async () => {
    try {
      await copyToClipboard(buildConfirmationText(publicOfferMessage.details))
      setConfirmationCopied(true)
    } catch (error) {
      setConfirmationCopied(false)
      window.alert('This browser did not accept the copy. Please try again.')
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

          <a
            className="rz-brand"
            href="#home"
            onClick={event => {
              event.preventDefault()
              closeMenu()
              window.scrollTo(0, 0)
            }}
          >
          <img src="https://raw.githubusercontent.com/Afghanzai1/Red-Zorix-Website/main/IMG_3790.jpeg" alt="Red Zorix" style={{ height: 44, width: 'auto' }} />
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
            <a
              href="#about-us"
              onClick={event => {
                event.preventDefault()
                closeMenu()
                setShowAboutUs(true)
                window.scrollTo(0, 0)
              }}
            >
              About Us
            </a>
            <a href="#contact" onClick={closeMenu}>
              Contact Us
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

        {!showAboutUs && (
          <>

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
                  Contact Us
                </a>

                <a
                  className="rz-btn rz-btn-outline"
                  href="#about-us"
                  onClick={event => {
                    event.preventDefault()
                    closeMenu()
                    setShowAboutUs(true)
                    window.scrollTo(0, 0)
                  }}
                >
                  About Us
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
                  <div className="rz-offers-heading">
                    <h3 style={{ fontSize: '14px' }}>View All Available Oil Seller Offers & Buyer Requests</h3>
                    <p className="rz-offers-summary" style={{ margin: '3px 0 0', color: '#64748b', fontSize: '12px', lineHeight: 1.4 }}>
                      <span style={{ display: 'block', fontSize: '12px' }}>All Submitted Offers ({totalSubmittedOffers})</span>
                      <span style={{ display: 'block', fontSize: '12px' }}>All Active Offers ({totalActiveOffers})</span>
                      <span style={{ display: 'block', fontSize: '12px' }}>S.S Date: 10.12.2026</span>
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

                    <a
                      className="rz-btn rz-btn-outline"
                      href={offersCsvUrl()}
                      download="redzorix-active-offers.csv"
                      style={{ color: '#203b5d', borderColor: '#dce3eb' }}
                    >
                      Download CSV
                    </a>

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
                  <>
                  {copyFeedback && (
                    <div className={`rz-copy-feedback ${copyFeedback.type} rz-copy-banner`} role="status">
                      {copyFeedback.text}
                    </div>
                  )}

                  <div className="rz-table-scroll">
                    <table className="rz-table rz-compact-table">
                      <thead>
                        <tr>
                          <th>Ref / Date</th>
                          <th>Type</th>
                          <th>Product</th>
                          <th>Qty (MT)</th>
                          <th>Price (USD/MT)</th>
                          <th className="rz-hide-sm">Location</th>
                          <th className="rz-hide-sm">Execution Terms</th>
                          <th className="rz-hide-sm">Payment Method</th>
                          <th className="rz-hide-sm">Expiry</th>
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
                            <td className="rz-ref-cell">
                              <strong>{item.offer_reference}</strong>
                              <span className="rz-sub">{formatDate(item.issued_at)}</span>
                            </td>
                            <td>{item.role}</td>
                            <td className="rz-product-cell">
                              {item.product_name}
                              <span className="rz-mobile-offer-meta">Delivery: {item.delivery_location || '-'}</span>
                              <span className="rz-mobile-offer-meta">Execution: {item.trade_terms || '-'}</span>
                              <span className="rz-mobile-offer-meta">Payment: {item.payment_method || '-'}</span>
                              <span className="rz-mobile-offer-meta">Expiry: {formatDate(item.expires_at)}</span>
                            </td>
                            <td>{item.quantity}</td>
                            <td className="rz-price-cell">{item.price || 'On request'}</td>
                            <td className="rz-hide-sm">{item.delivery_location}</td>
                            <td className="rz-hide-sm">{item.trade_terms || '-'}</td>
                            <td className="rz-hide-sm">{item.payment_method || '-'}</td>
                            <td className="rz-hide-sm">{formatDate(item.expires_at)}</td>
                            <td>
                              <span className={`rz-role ${item.status === 'EXPIRED' ? 'rz-expired' : ''}`}>
                                {item.status}
                              </span>
                            </td>
                            <td className="rz-act-cell">
                              <button
                                className="rz-icon-btn"
                                type="button"
                                onClick={() => downloadOfferPdfFile(offerPdfFromListItem(item)).catch(() => window.alert('The PDF could not be created. Please try again.'))}
                                title="Download RED ZORIX A4 PDF"
                                aria-label="Download RED ZORIX A4 PDF"
                              >
                                <FileDown size={14} />
                              </button>
                              <a
                                className="rz-icon-btn rz-icon-wa"
                                href={buildWhatsAppInquiryUrl(item.offer_reference)}
                                target="_blank"
                                rel="noreferrer"
                                title="WhatsApp Inquiry"
                                aria-label="WhatsApp Inquiry"
                              >
                                <MessageCircle size={14} />
                              </a>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  </>
                )}

                {totalOfferPages >= 1 && !loadingOffers && (
                  <div className="rz-offer-pagination">
                    <span>
                      Page {offerPage} of {totalOfferPages}
                    </span>
                    <div>
                      <button
                        className="rz-btn rz-btn-outline"
                        type="button"
                        disabled={offerPage <= 1}
                        onClick={() => loadOffers(1)}
                      >
                        First
                      </button>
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
                    <label htmlFor="public_trade_terms">Execution Terms</label>
                    <select
                      id="public_trade_terms"
                      name="trade_terms"
                      value={publicOffer.trade_terms}
                      onChange={updatePublicOffer}
                    >
                      <option value="">Select execution terms</option>
                      <option value="FOB">FOB</option>
                      <option value="CIF">CIF</option>
                      <option value="CFR">CFR</option>
                      <option value="STS / OPL">STS / OPL</option>
                      <option value="DEP & PAY">DEP & PAY</option>
                      <option value="TTT">TTT</option>
                      <option value="TTV">TTV</option>
                      <option value="By Agreement">By Agreement</option>
                    </select>
                  </div>

                  <div className="rz-field rz-field-full">
                    <label htmlFor="public_payment_method">Payment Method</label>
                    <select
                      id="public_payment_method"
                      name="payment_method"
                      value={publicOffer.payment_method}
                      onChange={updatePublicOffer}
                    >
                      <option value="">Select payment method</option>
                      <option value="LC, DLC, SBLC">LC, DLC, SBLC</option>
                      <option value="Bank Transfer">Bank Transfer</option>
                      <option value="Exchange Transfer">Exchange Transfer</option>
                      <option value="Cash Against Inject">Cash Against Inject</option>
                      <option value="By Agreement">By Agreement</option>
                    </select>
                  </div>

                  <div className="rz-field rz-field-full">
                    <label htmlFor="public_penalty_guarantee">Penalty Guarantee Request</label>
                    <select
                      id="public_penalty_guarantee"
                      name="penalty_guarantee"
                      value={publicOffer.penalty_guarantee}
                      onChange={updatePublicOffer}
                    >
                      <option value="">Select penalty guarantee amount</option>
                      <option value="USD 50,000">USD 50,000</option>
                      <option value="USD 100,000">USD 100,000</option>
                      <option value="USD 200,000">USD 200,000</option>
                      <option value="By Agreement">By Agreement</option>
                    </select>
                  </div>

                  <div className="rz-field rz-field-full">
                    <label htmlFor="public_penalty_guarantee_timing">Penalty Guarantee Timing</label>
                    <select
                      id="public_penalty_guarantee_timing"
                      name="penalty_guarantee_timing"
                      value={publicOffer.penalty_guarantee_timing}
                      onChange={updatePublicOffer}
                      required={Boolean(publicOffer.penalty_guarantee)}
                    >
                      <option value="">Select timing</option>
                      <option value="Before contract and exchange of documents">Before contract and exchange of documents</option>
                      <option value="After exchange of documents">After exchange of documents</option>
                    </select>
                  </div>

                  <div className="rz-field rz-field-full rz-field-identity">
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
                    <label htmlFor="public_website">Company Website 1 (optional)</label>
                    <input
                      id="public_website"
                      name="website"
                      type="url"
                      value={publicOffer.website}
                      onChange={updatePublicOffer}
                      placeholder="www.example.com"
                      maxLength={200}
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
                    <label htmlFor="public_capacity">Authority Level (optional)</label>
                    <select
                      id="public_capacity"
                      name="capacity"
                      value={publicOffer.capacity}
                      onChange={updatePublicOffer}
                    >
                      <option value="">Not specified</option>
                      <option value="Title Owner">Title Owner – holds the product/title directly</option>
                      <option value="Authorized Representative">Authorized Representative – has written authority from the owner</option>
                      <option value="Broker">Broker – arranges the deal, does not hold the title</option>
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
                    <label htmlFor="public_email">Email (Personal or Business)</label>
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
                    <label htmlFor="public_whatsapp">WhatsApp (with country code)</label>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <select
                        name="whatsapp_country"
                        aria-label="Country code"
                        value={publicOffer.whatsapp_country}
                        onChange={updatePublicOffer}
                        style={{ flex: '0 0 auto', maxWidth: 170 }}
                      >
                        {WHATSAPP_COUNTRY_CODES.map(item => (
                          <option key={item.code} value={item.code}>{item.label}</option>
                        ))}
                      </select>
                      <input
                        id="public_whatsapp"
                        name="whatsapp"
                        type="tel"
                        inputMode="numeric"
                        value={publicOffer.whatsapp}
                        onChange={updatePublicOffer}
                        placeholder="e.g. 585279898"
                        maxLength={20}
                        style={{ flex: 1, minWidth: 0 }}
                      />
                    </div>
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

                  {TURNSTILE_SITE_KEY && (
                    <div className="rz-field rz-field-full">
                      <div id="rz-turnstile" />
                    </div>
                  )}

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

                        <div>
                          <span>Offer Type</span>
                          <strong>{publicOfferMessage.details.offerType}</strong>
                        </div>

                        <div>
                          <span>Product</span>
                          <strong>{publicOfferMessage.details.product}</strong>
                        </div>

                        <div>
                          <span>Quantity (MT)</span>
                          <strong>{publicOfferMessage.details.quantity}</strong>
                        </div>

                        <div>
                          <span>Price per MT (USD)</span>
                          <strong>{publicOfferMessage.details.price || 'On request'}</strong>
                        </div>

                        <div>
                          <span>Delivery Location</span>
                          <strong>{publicOfferMessage.details.location}</strong>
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

                        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', margin: '14px 0' }}>
                          <button
                            type="button"
                            className="rz-icon-btn"
                            title="Download RED ZORIX branded offer PDF"
                            aria-label="Download RED ZORIX branded offer PDF"
                            onClick={() => downloadOfferPdfFile(publicOfferMessage.details).catch(() => window.alert('The PDF could not be created. Please try again.'))}
                          >
                            <FileDown size={16} />
                          </button>
                          <a
                            className="rz-icon-btn rz-icon-wa"
                            href={buildWhatsAppInquiryUrl(publicOfferMessage.details.offerReference)}
                            target="_blank"
                            rel="noopener noreferrer"
                            title="WhatsApp to RED ZORIX"
                            aria-label="WhatsApp to RED ZORIX"
                          >
                            <MessageCircle size={16} />
                          </a>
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


              {/* DAILY OFFERS EMAIL SUBSCRIPTION */}
              <form className="rz-offers-wrap" onSubmit={subscribeToDigest} style={{ display: 'grid', gap: 12 }}>
                <div>
                  <h3 style={{ margin: 0 }}>Receive Today's Offers by Email</h3>
                  <p style={{ margin: '5px 0 0', color: '#64748b' }}>
                    Every day at 5:00 PM (Dubai time) we email the offers published since the previous day's email, with a CSV file attached.
                  </p>
                </div>

                <input
                  type="email"
                  placeholder="Your business email"
                  value={subscribeEmail}
                  onChange={event => setSubscribeEmail(event.target.value)}
                  required
                  style={{ padding: 10, borderRadius: 8, border: '1px solid #dce3eb' }}
                />

                <label style={{ display: 'flex', gap: 8, alignItems: 'flex-start', fontSize: 14 }}>
                  <input
                    type="checkbox"
                    checked={subscribeConsent}
                    onChange={event => setSubscribeConsent(event.target.checked)}
                    required
                  />
                  <span>
                    I agree to receive the RED ZORIX daily offers email. I can unsubscribe at any time using the link in each email.
                  </span>
                </label>

                <div>
                  <button className="rz-btn rz-btn-gold" type="submit" disabled={subscribing}>
                    {subscribing ? 'Subscribing...' : 'Subscribe'}
                  </button>
                </div>

                {subscribeMessage && (
                  <div
                    className={`rz-message ${subscribeMessage.type === 'success' ? 'rz-success' : 'rz-error'}`}
                    role="status"
                  >
                    {subscribeMessage.text}
                  </div>
                )}
              </form>

            <div style={{ height: 24 }} />

            {/* 4. OILDEXT PROMO (RED ZORIX does not use member login) */}

            <div className="rz-panel rz-member-block" id="member-account">
              <div className="rz-oildext-promo">
                <h3>Join OILDEXT – Get Your Oil Business Listed</h3>

                <p dir="rtl" lang="fa">
   If you would like your company name, address, website link, and WhatsApp number to be registered and published on the OILDEXT platform as an entity active in the oil trade, please register via the link below.
                </p>

                <a
                  className="rz-btn rz-btn-gold"
                  href={OILDEXT_URL}
                  target="_blank"
                  rel="noreferrer"
                >
                  REGISTER ON OILDEXT <ArrowRight size={15} />
                </a>

                <small className="rz-promo-url">www.oildext.online</small>
              </div>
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

            <a href="https://oilprice.com" target="_blank" rel="noopener noreferrer" style={{ display: 'inline-block', padding: '10px 18px', border: '1px solid #c49a45', borderRadius: 999, color: '#0f2a44', fontWeight: 700, textDecoration: 'none', marginBottom: 24 }}>Oilprice.com ↗</a>

            <HomeNewsStrip />

            <div className="rz-panel">
              <h3>Live Oil Price Chart (Brent)</h3>
              <TradingViewChart />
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

             
<div className="rz-contact-item">
  <Building2 size={20} />
  <div>
    <strong>Business Location</strong>
    <a
      href="https://www.google.com/maps/search/?api=1&query=Ontario+Tower+Business+Bay+Dubai"
      target="_blank"
      rel="noreferrer"
    >
      Ontario Tower, Business Bay, Dubai,
      United Arab Emirates
    </a>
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
    <strong>Office</strong>
    <a href="tel:+97143219598">+971 4 321 9598</a>
  </div>
</div>

<div className="rz-contact-item">
  <MessageCircle size={20} />
  <div>
    <strong>Red Zorix CEO WhatsApp</strong>
    <a
      href="https://wa.me/971585269898"
      target="_blank"
      rel="noreferrer"
    >
      {PERSONAL_WHATSAPP_DISPLAY}
    </a>
  </div>
</div>

<div className="rz-contact-item">
  <MessageCircle size={20} />
  <div>
    <strong>RED ZORIX Company WhatsApp</strong>
    <a
      href="https://wa.me/971585279898"
      target="_blank"
      rel="noreferrer"
    >
      {COMPANY_WHATSAPP_DISPLAY}
    </a>
  </div>
</div>
              <div className="rz-social" style={{ display: 'flex', gap: 14, justifyContent: 'center', marginTop: 20 }}>
                <a href="https://www.tiktok.com/@redzorix" target="_blank" rel="noopener noreferrer" aria-label="TikTok"><Music size={20} /></a>
                <a href="https://www.instagram.com/redzorix" target="_blank" rel="noopener noreferrer" aria-label="Instagram"><Instagram size={20} /></a>
                <a href="https://www.linkedin.com/in/afghanzaii" target="_blank" rel="noopener noreferrer" aria-label="LinkedIn"><Linkedin size={20} /></a>
                <a href="https://www.facebook.com/share/1S2HnPBJXx/" target="_blank" rel="noopener noreferrer" aria-label="Facebook"><Facebook size={20} /></a>
<a href="https://x.com/redzorix" target="_blank" rel="noopener noreferrer" aria-label="X"><Twitter size={20} /></a>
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
              <a href={REDZORIX_ONLINE_URL} target="_blank" rel="noreferrer">
                {REDZORIX_ONLINE_URL}
              </a>
            </div>

          </div>
        </section>


          </>
        )}

        {showAboutUs && (
          <>
            <section className="rz-section rz-section-white" id="about-us">
              <div className="rz-container" style={{ textAlign: "center" }}>
                <img src="https://raw.githubusercontent.com/Afghanzai1/Red-Zorix-Website/main/RZ_Business_Activities.jpg" alt="Red Zorix Oil Trading LLC business activities" style={{ maxWidth: 420, width: "100%", height: "auto", margin: "0 auto 24px", display: "block" }} />
              </div>
              <div className="rz-container">
                <div className="rz-section-head">
                  <div className="rz-kicker">About Us</div>
                  <h2>Company Documents</h2>
                  <p>Official company profile, policies and reference documents of RED ZORIX OIL TRADING LLC.</p>
                </div>
              </div>
            </section>

        <section className="rz-section" id="documents">
          <div className="rz-container">
            <div className="rz-panel">
              <h3>Company Documents</h3>
              <div className="rz-table-scroll">
                <table className="rz-table">
                  <thead>
                    <tr>
                      <th>Document</th>
                      <th>Open</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td>CEO Message</td>
                      <td><button type="button" onClick={() => setPdfView({ title: "CEO Message", file: "Zorix_CEO_Message.pdf" })} style={{ background: "#1d3b58", color: "#ffffff", border: "none", borderRadius: 8, padding: "8px 14px", cursor: "pointer", fontWeight: 600 }}>View ↗</button></td>
                    </tr>
                    <tr>
                      <td>Corporate Policy (Draft)</td>
                      <td><button type="button" onClick={() => setPdfView({ title: "Corporate Policy (Draft)", file: "RZ_Corporate_Rules_Regulations_Pack_EN_v1.0_DRAFT%202.pdf" })} style={{ background: "#1d3b58", color: "#ffffff", border: "none", borderRadius: 8, padding: "8px 14px", cursor: "pointer", fontWeight: 600 }}>View ↗</button></td>
                    </tr>
                    <tr>
                      <td>Privacy & Terms</td>
                      <td><button type="button" onClick={() => setPdfView({ title: "Privacy & Terms", file: "Red_Zorix_Website_Policy.pdf" })} style={{ background: "#1d3b58", color: "#ffffff", border: "none", borderRadius: 8, padding: "8px 14px", cursor: "pointer", fontWeight: 600 }}>View ↗</button></td>
                    </tr>
                    <tr>
                      <td>Management Capabilities</td>
                      <td><button type="button" onClick={() => setPdfView({ title: "Management Capabilities", file: "Management_Capabilities.pdf" })} style={{ background: "#1d3b58", color: "#ffffff", border: "none", borderRadius: 8, padding: "8px 14px", cursor: "pointer", fontWeight: 600 }}>View ↗</button></td>
                    </tr>
                    <tr>
                      <td>300 Q&A</td>
                      <td><button type="button" onClick={() => setPdfView({ title: "300 Q&A", file: "Red_Zorix_Oil_Trading_QA_Slides.pdf" })} style={{ background: "#1d3b58", color: "#ffffff", border: "none", borderRadius: 8, padding: "8px 14px", cursor: "pointer", fontWeight: 600 }}>View ↗</button></td>
                    </tr>
                    <tr>
                      <td>Corporate Profile</td>
                      <td><button type="button" onClick={() => setPdfView({ title: "Corporate Profile", file: "RedZorix_Company_Profile_Slides_Red_v2.pdf" })} style={{ background: "#1d3b58", color: "#ffffff", border: "none", borderRadius: 8, padding: "8px 14px", cursor: "pointer", fontWeight: 600 }}>View ↗</button></td>
                    </tr>
                    <tr>
                      <td>Professional Framework</td>
                      <td><button type="button" onClick={() => setPdfView({ title: "Professional Framework", file: "Negotiation_17_Factors_Slides.pdf" })} style={{ background: "#1d3b58", color: "#ffffff", border: "none", borderRadius: 8, padding: "8px 14px", cursor: "pointer", fontWeight: 600 }}>View ↗</button></td>
                    </tr>
                    <tr>
                      <td>Visual Messages</td>
                      <td><button type="button" onClick={() => setPdfView({ title: "Visual Messages", file: "Red_Zorix_Messages_Summary_with_Cover.pdf" })} style={{ background: "#1d3b58", color: "#ffffff", border: "none", borderRadius: 8, padding: "8px 14px", cursor: "pointer", fontWeight: 600 }}>View ↗</button></td>
                    </tr>
                    <tr>
                      <td>Visual Messages - Master Book</td>
                      <td><button type="button" onClick={() => setPdfView({ title: "Visual Messages - Master Book", file: "Red_Zorix_Visual_Messages_Master_Book.pdf" })} style={{ background: "#1d3b58", color: "#ffffff", border: "none", borderRadius: 8, padding: "8px 14px", cursor: "pointer", fontWeight: 600 }}>View ↗</button></td>
                    </tr>
                    <tr>
                      <td>Website Policy (Oct 2026)</td>
                      <td><button type="button" onClick={() => setPdfView({ title: "Website Policy (Oct 2026)", file: "W%20E%20B%20S%20I%20T%20E%20P%20O%20L%20I%20C%20Y.pdf" })} style={{ background: "#1d3b58", color: "#ffffff", border: "none", borderRadius: 8, padding: "8px 14px", cursor: "pointer", fontWeight: 600 }}>View ↗</button></td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </section>
          {pdfView && <PdfViewer title={pdfView.title} file={pdfView.file} onClose={() => setPdfView(null)} />}
          </>
        )}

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
              href="https://redzorix.site"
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
