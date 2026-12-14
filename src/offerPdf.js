// Builds a one-page A4 "offer confirmation" PDF in an invoice-style layout.
// jsPDF is loaded only when a PDF is requested, so it does not slow down the first page load.

const COMPANY = {
  name: 'RED ZORIX OIL TRADING LLC',
  tagline: 'ENERGY \u00B7 TRADE \u00B7 PARTNERSHIP',
  website: 'redzorix.com',
  email: 'info@redzorix.com',
  whatsapp: '+971 58 527 9898'
}

const LOGO_URL = 'https://raw.githubusercontent.com/Afghanzai1/Red-Zorix-Website/main/IMG_3790.jpeg'

const NAVY = [32, 59, 93]
const INK = [31, 41, 55]
const GOLD = [189, 152, 85]
const MUTED = [100, 116, 139]
const LINE = [226, 231, 238]
const PANEL = [246, 248, 251]

const ARABIC_SCRIPT = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/
const hasArabicScript = value => ARABIC_SCRIPT.test(String(value ?? ''))

// The built-in PDF fonts only cover Latin letters. Persian and Arabic use the embedded font;
// any other script is shown as "?".
const makeClean = allowArabic => value => String(value ?? '')
  .replace(/[\u2018\u2019]/g, "'")
  .replace(/[\u201C\u201D]/g, '"')
  .replace(allowArabic
    ? /[^\x20-\x7E\u00A0-\u00FF\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF\u200C\u200D]/g
    : /[^\x20-\x7E\u00A0-\u00FF]/g, '?')
  .trim()

const formatPdfDate = value => {
  const date = new Date(value)

  if (Number.isNaN(date.getTime())) return '-'

  return date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
}

const loadImage = source => new Promise((resolve, reject) => {
  const image = new Image()
  image.onload = () => resolve(image)
  image.onerror = reject
  image.src = source
})

// Returns { dataUrl, width, height } or null when the logo cannot be loaded (the PDF is still created).
async function loadLogo(logoDataUrl) {
  try {
    let dataUrl = logoDataUrl

    if (!dataUrl) {
      const response = await fetch(LOGO_URL)
      if (!response.ok) return null

      const blob = await response.blob()
      dataUrl = await new Promise((resolve, reject) => {
        const reader = new FileReader()
        reader.onload = () => resolve(reader.result)
        reader.onerror = reject
        reader.readAsDataURL(blob)
      })
    }

    const image = await loadImage(dataUrl)
    return { dataUrl, width: image.naturalWidth, height: image.naturalHeight }
  } catch (error) {
    return null
  }
}

export async function downloadOfferPdf(offer, options = {}) {
  const { jsPDF } = await import('jspdf')
  const logo = options.skipLogo ? null : await loadLogo(options.logoDataUrl)

  const doc = new jsPDF({ unit: 'mm', format: 'a4' })

  // Load the Persian/Arabic font only when some value in this offer actually needs it.
  const needsArabic = [
    offer.offerType, offer.product, offer.quantity, offer.price,
    offer.location, offer.tradeTerms, offer.paymentMethod
  ].some(hasArabicScript)

  let arabicReady = false

  if (needsArabic) {
    try {
      const { VAZIRMATN_BOLD_BASE64 } = await import('./fonts/vazirmatnBold.js')
      doc.addFileToVFS('Vazirmatn-Bold.ttf', VAZIRMATN_BOLD_BASE64)
      doc.addFont('Vazirmatn-Bold.ttf', 'Vazirmatn', 'normal', undefined, 'Identity-H')
      arabicReady = true
    } catch (error) {
      arabicReady = false
    }
  }

  const clean = makeClean(arabicReady)
  const pageWidth = 210
  const left = 18
  const right = pageWidth - 18
  const contentWidth = right - left

  const color = value => doc.setTextColor(value[0], value[1], value[2])
  const fill = value => doc.setFillColor(value[0], value[1], value[2])
  const stroke = value => doc.setDrawColor(value[0], value[1], value[2])

  // ---------- Letterhead: logo and name on the left, contact details on the right ----------
  let textLeft = left

  if (logo) {
    const logoHeight = 24
    const logoWidth = (logo.width / logo.height) * logoHeight
    doc.addImage(logo.dataUrl, 'JPEG', left, 14, logoWidth, logoHeight)
    textLeft = left + logoWidth + 5
  }

  doc.setFont('helvetica', 'bold')
  doc.setFontSize(15)
  color(NAVY)
  doc.text(COMPANY.name, textLeft, 24)

  doc.setFont('helvetica', 'normal')
  doc.setFontSize(7.5)
  color(GOLD)
  doc.text(COMPANY.tagline, textLeft, 30, { charSpace: 0.6 })

  doc.setFontSize(8.5)
  color(MUTED)
  doc.text(COMPANY.website, right, 20, { align: 'right' })
  doc.text(COMPANY.email, right, 25, { align: 'right' })
  doc.text(`WhatsApp ${COMPANY.whatsapp}`, right, 30, { align: 'right' })

  stroke(GOLD)
  doc.setLineWidth(0.7)
  doc.line(left, 43, right, 43)

  // ---------- Title and status ----------
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(19)
  color(NAVY)
  doc.text('OFFER CONFIRMATION', left, 58)

  const status = clean(offer.status || 'PUBLISHED').toUpperCase()
  doc.setFontSize(8)
  const badgeWidth = doc.getTextWidth(status) + 10
  fill([237, 242, 247])
  doc.roundedRect(right - badgeWidth, 52.5, badgeWidth, 7.5, 3.75, 3.75, 'F')
  color(NAVY)
  doc.text(status, right - badgeWidth / 2, 57.6, { align: 'center' })

  // ---------- Reference panel ----------
  const meta = [
    ['OFFER REFERENCE', clean(offer.offerReference)],
    ...(offer.memberReference ? [['MEMBER REFERENCE', clean(offer.memberReference)]] : []),
    ['ISSUE DATE', formatPdfDate(offer.issuedAt)],
    ['EXPIRY DATE', formatPdfDate(offer.expiresAt)]
  ]

  const panelTop = 67
  const panelHeight = 20
  fill(PANEL)
  doc.roundedRect(left, panelTop, contentWidth, panelHeight, 2, 2, 'F')

  const columnWidth = contentWidth / meta.length

  meta.forEach(([label, value], index) => {
    const x = left + columnWidth * index + 6

    doc.setFont('helvetica', 'normal')
    doc.setFontSize(7)
    color(MUTED)
    doc.text(label, x, panelTop + 7.5, { charSpace: 0.4 })

    doc.setFont('helvetica', 'bold')
    doc.setFontSize(11.5)
    color(NAVY)
    doc.text(value || '-', x, panelTop + 15)
  })

  // ---------- Offer details table ----------
  let y = 99

  doc.setFont('helvetica', 'bold')
  doc.setFontSize(8.5)
  color(GOLD)
  doc.text('OFFER DETAILS', left, y, { charSpace: 0.8 })
  y += 3

  stroke(NAVY)
  doc.setLineWidth(0.5)
  doc.line(left, y, right, y)

  const rows = [
    ['Offer Type', clean(offer.offerType)],
    ['Product', clean(offer.product)],
    ['Quantity (MT)', clean(offer.quantity)],
    ['Price per MT (USD)', clean(offer.price) || 'On request'],
    ['Delivery Location', clean(offer.location)],
    ['Delivery Terms', clean(offer.tradeTerms) || 'Not specified'],
    ['Payment Method', clean(offer.paymentMethod) || 'Not specified']
  ]

  const labelX = left + 4
  const valueX = left + 62
  const valueWidth = right - valueX - 4

  rows.forEach(([label, value], index) => {
    const lines = doc.splitTextToSize(value || '-', valueWidth)
    const rowHeight = Math.max(12, lines.length * 5 + 7)

    if (index % 2 === 1) {
      fill([250, 251, 253])
      doc.rect(left, y, contentWidth, rowHeight, 'F')
    }

    doc.setFont('helvetica', 'normal')
    doc.setFontSize(9)
    color(MUTED)
    doc.text(label, labelX, y + 7.6)

    color(INK)
    doc.setFontSize(10.5)

    if (arabicReady && hasArabicScript(value)) {
      // Persian/Arabic text reads right to left, so it sits against the right edge of the value column.
      doc.setFont('Vazirmatn', 'normal')
      doc.text(lines, right - 4, y + 7.6, { align: 'right' })
    } else {
      doc.setFont('helvetica', 'bold')
      doc.text(lines, valueX, y + 7.6)
    }

    y += rowHeight
    stroke(LINE)
    doc.setLineWidth(0.25)
    doc.line(left, y, right, y)
  })

  // ---------- Closing note ----------
  y += 16
  doc.setFont('helvetica', 'italic')
  doc.setFontSize(10)
  color(MUTED)
  doc.text('Thank you for your connection and trust.', pageWidth / 2, y, { align: 'center' })

  // ---------- Footer ----------
  stroke(LINE)
  doc.setLineWidth(0.25)
  doc.line(left, 281, right, 281)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(7.5)
  color(MUTED)
  doc.text(`Offer ${clean(offer.offerReference)}`, left, 286)
  doc.text(`Issued ${formatPdfDate(offer.issuedAt)}`, right, 286, { align: 'right' })

  const fileName = `RedZorix-Offer-${clean(offer.offerReference).replace(/[^A-Za-z0-9-]/g, '') || 'confirmation'}.pdf`

  if (options.returnBytes) return { fileName, bytes: doc.output('arraybuffer') }

  doc.save(fileName)
  return { fileName }
}
