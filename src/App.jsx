

import React from 'react'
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
  CheckCircle2
} from 'lucide-react'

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
    text: 'Connecting qualified commercial interests and coordinating communication between parties.'
  },
  {
    icon: Handshake,
    title: 'Transaction Support',
    text: 'Supporting negotiations, documentation review and practical transaction planning.'
  }
]

export default function App() {
  const [menuOpen, setMenuOpen] = React.useState(false)

  const closeMenu = () => setMenuOpen(false)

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
          <a href="#services" onClick={closeMenu}>Services</a>
          <a href="#contact" onClick={closeMenu}>Contact</a>
          <a className="nav-cta" href="#contact" onClick={closeMenu}>
            Contact Us <ArrowRight size={16} />
          </a>
        </nav>
      </header>

      <main>
        <section className="hero">
          <div className="hero-content">
            <span className="eyebrow">ENERGY · TRADE · PARTNERSHIP</span>
            <h1>Connecting Global Energy Markets.</h1>
            <p>
              Commercial coordination and transaction support
              for international oil and petroleum product trade.
            </p>
            <div className="hero-actions">
              <a className="btn-primary" href="#contact">
                Discuss a Transaction <ArrowRight size={17} />
              </a>
              <a className="btn-outline" href="#products">Explore Products</a>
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
          <div><strong>01</strong><span>Market Analysis</span></div>
          <div><strong>02</strong><span>Counterparty Review</span></div>
          <div><strong>03</strong><span>Execution Planning</span></div>
          <div><strong>04</strong><span>Risk Awareness</span></div>
        </section>

        <section className="section about" id="about">
          <div className="section-heading">
            <span className="eyebrow">WHO WE ARE</span>
            <h2>Trade with clarity.<br />Proceed with evidence.</h2>
          </div>
          <div className="about-text">
            <p>
              RED ZORIX OIL TRADING LLC is a Dubai-based company
              focused on international crude oil and refined petroleum
              product trading opportunities.
            </p>
            <p>
              Our approach emphasizes commercial clarity, counterparty
              review, documented communication and practical risk
              assessment throughout the transaction process.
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
            <p>Commercial interests across selected global energy commodities.</p>
          </div>
          <div className="product-grid">
            {products.map((product, index) => (
              <div className="product-card" key={product}>
                <span className="product-number">0{index + 1}</span>
                <Droplets size={25} />
                <h3>{product}</h3>
                <span className="product-arrow"><ArrowRight size={17} /></span>
              </div>
            ))}
          </div>
        </section>

        <section className="section services" id="services">
          <div className="section-title">
            <span className="eyebrow">WHAT WE DO</span>
            <h2>Commercial Support</h2>
            <p>A structured approach to international trade opportunities.</p>
          </div>
          <div className="service-grid">
            {services.map(({ icon: Icon, title, text }) => (
              <article className="service-card" key={title}>
                <div className="service-icon"><Icon size={27} /></div>
                <h3>{title}</h3>
                <p>{text}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="principles">
          <span className="eyebrow">OUR PRINCIPLES</span>
          <h2>Claims are not proof.<br />Evidence matters.</h2>
          <p>
            Our decisions are guided by market analysis, verification,
            execution planning and risk awareness — not verbal promises
            or unsupported documents.
          </p>
          <div className="principle-points">
            <span><CheckCircle2 /> Documented communication</span>
            <span><CheckCircle2 /> Clear commercial roles</span>
            <span><CheckCircle2 /> Evidence-based assessment</span>
          </div>
        </section>

        <section className="contact section" id="contact">
          <div>
            <span className="eyebrow">START A CONVERSATION</span>
            <h2>Discuss a genuine<br />trade opportunity.</h2>
            <p>
              Contact our team with your commercial requirements.
              All opportunities are subject to review and verification.
            </p>
          </div>
          <div className="contact-card">
            <a href="mailto:info@redzorix.com">
              <Mail /> info@redzorix.com
            </a>
            <a href="https://wa.me/971585269898" target="_blank" rel="noreferrer">
              <Phone /> +971 58 526 9898
            </a>
            <span><Globe2 /> Dubai, United Arab Emirates</span>
          </div>
        </section>

        <section className="disclaimer">
          <ShieldCheck size={21} />
          <p>
            All offers and transaction information are subject to
            independent review, verification and mutually agreed
            contractual terms. Website content does not constitute
            a confirmed offer of product or proof of availability.
          </p>
        </section>
      </main>

      <footer className="footer">
        <a className="brand footer-brand" href="#">
          <span className="brand-mark">RZ</span>
          <span><strong>RED ZORIX</strong><small>OIL TRADING LLC</small></span>
        </a>
        <span>ENERGY · TRADE · PARTNERSHIP</span>
        <span>© {new Date().getFullYear()} RED ZORIX OIL TRADING LLC</span>
        <strong>OIL FOR MONEY</strong>
      </footer>
    </div>
  )
}
