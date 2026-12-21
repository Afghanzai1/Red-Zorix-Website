// Builds a one-page A4 "offer confirmation" PDF in an invoice-style layout.
// jsPDF is loaded only when a PDF is requested, so it does not slow down the first page load.

import {
  COMPANY, NAVY, INK, GOLD, MUTED, LINE, PANEL,
  hasArabicScript, makeClean, formatPdfDate, loadLogo, registerArabicFont
} from './pdfShared.js'

export async function downloadOfferPdf(offer, options = {}) {
  const { jsPDF } = await import('jspdf')
  const logo = options.skipLogo ? null : await loadLogo(options.logoDataUrl)

  const doc = new jsPDF({ unit: 'mm', format: 'a4' })

  // Load the Persian/Arabic font only when some value in this offer actually needs it.
  const needsArabic = [
    offer.offerType, offer.product, offer.quantity, offer.price,
    offer.location, offer.tradeTerms, offer.paymentMethod, offer.penaltyGuarantee, offer.penaltyGuaranteeTiming
  ].some(hasArabicScript)

  const arabicReady = needsArabic ? await registerArabicFont(doc) : false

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
    ['Payment Method', clean(offer.paymentMethod) || 'Not specified'],
    ['Penalty Guarantee Request', clean(offer.penaltyGuarantee) || 'Not specified'],
    ['Penalty Guarantee Timing', clean(offer.penaltyGuaranteeTiming) || 'Not specified']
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
