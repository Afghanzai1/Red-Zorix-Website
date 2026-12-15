// Builds the "available offers" PDF: A4 landscape, ten offers per page, with the RED ZORIX letterhead
// on every page and a notice on the first page. Customers share this file, so it carries the company details.

import {
  COMPANY, NAVY, INK, GOLD, MUTED, LINE, PANEL,
  hasArabicScript, makeClean, formatPdfDate, loadLogo, registerArabicFont
} from './pdfShared.js'

const ROWS_PER_PAGE = 10

const NOTICE = 'These offers have been extracted from the RED ZORIX website. No confirmation, verification or '
  + 'credibility of any offer is guaranteed. Users may decide independently.'

// Column widths add up to the usable page width (297 - 2 x 12 = 273 mm).
const COLUMNS = [
  { key: 'reference', label: 'REFERENCE', width: 24, bold: true },
  { key: 'type', label: 'TYPE', width: 22 },
  { key: 'product', label: 'PRODUCT', width: 40, bold: true },
  { key: 'quantity', label: 'QTY (MT)', width: 22 },
  { key: 'price', label: 'PRICE (USD/MT)', width: 26 },
  { key: 'location', label: 'DELIVERY LOCATION', width: 44 },
  { key: 'terms', label: 'TERMS', width: 18 },
  { key: 'payment', label: 'PAYMENT', width: 32 },
  { key: 'issued', label: 'ISSUED', width: 22 },
  { key: 'expires', label: 'EXPIRES', width: 23 }
]

// Reads the CSV that the website already serves (header row first) and returns plain offer objects.
export function parseOffersCsv(csvText) {
  const rows = []
  let row = []
  let cell = ''
  let quoted = false
  const text = String(csvText || '').replace(/^\uFEFF/, '')

  for (let index = 0; index < text.length; index += 1) {
    const character = text[index]

    if (quoted) {
      if (character === '"' && text[index + 1] === '"') {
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
      row.push(cell)
      cell = ''
    } else if (character === '\n' || character === '\r') {
      if (character === '\r' && text[index + 1] === '\n') index += 1
      row.push(cell)
      cell = ''
      if (row.some(value => value !== '')) rows.push(row)
      row = []
    } else {
      cell += character
    }
  }

  if (cell !== '' || row.length) {
    row.push(cell)
    rows.push(row)
  }

  // The first row holds the column names. A leading apostrophe only protects spreadsheets from formulas.
  const unguard = value => String(value ?? '').replace(/^'(?=[=+\-@])/, '')
  const dateOnly = value => {
    const match = String(value ?? '').match(/\d{4}-\d{2}-\d{2}/)
    return match ? formatPdfDate(`${match[0]}T12:00:00Z`) : '-'
  }

  return rows.slice(1).map(values => ({
    reference: unguard(values[0]),
    type: unguard(values[1]),
    product: unguard(values[2]),
    quantity: unguard(values[3]),
    price: unguard(values[4]),
    location: unguard(values[5]),
    terms: unguard(values[6]),
    payment: unguard(values[7]),
    issued: dateOnly(values[8]),
    expires: dateOnly(values[9])
  }))
}

export async function downloadOffersTablePdf(csvText, options = {}) {
  const offers = parseOffersCsv(csvText)
  const { jsPDF } = await import('jspdf')
  const logo = options.skipLogo ? null : await loadLogo(options.logoDataUrl)

  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' })

  const needsArabic = offers.some(offer => Object.values(offer).some(hasArabicScript))
  const arabicReady = needsArabic ? await registerArabicFont(doc) : false
  const clean = makeClean(arabicReady)

  const pageWidth = 297
  const pageHeight = 210
  const left = 12
  const right = pageWidth - 12
  const bottomLimit = pageHeight - 14

  const color = value => doc.setTextColor(value[0], value[1], value[2])
  const fill = value => doc.setFillColor(value[0], value[1], value[2])
  const stroke = value => doc.setDrawColor(value[0], value[1], value[2])

  const today = new Date()
  const filterName = options.product && options.product !== 'All' ? clean(options.product) : ''

  // Letterhead: large on the first page, slim on the others. Returns the y position where content can start.
  const drawLetterhead = first => {
    const logoHeight = first ? 17 : 10
    const top = first ? 9 : 7
    let textLeft = left

    if (logo) {
      const logoWidth = (logo.width / logo.height) * logoHeight
      doc.addImage(logo.dataUrl, 'JPEG', left, top, logoWidth, logoHeight, 'rzlogo')
      textLeft = left + logoWidth + 4
    }

    doc.setFont('helvetica', 'bold')
    doc.setFontSize(first ? 14 : 11)
    color(NAVY)
    doc.text(COMPANY.name, textLeft, top + (first ? 8 : 5))

    doc.setFont('helvetica', 'normal')
    doc.setFontSize(first ? 7 : 6)
    color(GOLD)
    doc.text(COMPANY.tagline, textLeft, top + (first ? 13.5 : 9), { charSpace: 0.5 })

    doc.setFontSize(first ? 8 : 7)
    color(MUTED)
    if (first) {
      doc.text(COMPANY.website, right, top + 4, { align: 'right' })
      doc.text(COMPANY.email, right, top + 8.5, { align: 'right' })
      doc.text(`WhatsApp ${COMPANY.whatsapp}`, right, top + 13, { align: 'right' })
    } else {
      doc.text(`${COMPANY.website}  |  ${COMPANY.email}  |  WhatsApp ${COMPANY.whatsapp}`, right, top + 6, { align: 'right' })
    }

    const ruleY = top + logoHeight + 3
    stroke(GOLD)
    doc.setLineWidth(0.6)
    doc.line(left, ruleY, right, ruleY)

    return ruleY + 6
  }

  const drawTableHeader = y => {
    fill(NAVY)
    doc.rect(left, y, right - left, 8, 'F')
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(7)
    color([255, 255, 255])

    let x = left

    COLUMNS.forEach(column => {
      doc.text(column.label, x + 2, y + 5.2, { charSpace: 0.25 })
      x += column.width
    })

    return y + 8
  }

  // ---------- First page: title, notice, table ----------
  let y = drawLetterhead(true)

  doc.setFont('helvetica', 'bold')
  doc.setFontSize(15)
  color(NAVY)
  doc.text('AVAILABLE OIL SELLER OFFERS & BUYER REQUESTS', left, y + 5)

  doc.setFont('helvetica', 'normal')
  doc.setFontSize(8.5)
  color(MUTED)
  const subtitle = [
    `As of ${formatPdfDate(today.toISOString())}`,
    `${offers.length} active ${offers.length === 1 ? 'offer' : 'offers'}`,
    filterName ? `Product: ${filterName}` : 'All products'
  ].join('   \u00B7   ')
  doc.text(subtitle, left, y + 11)

  // Notice box with a gold bar on the left
  const noticeLines = doc.splitTextToSize(NOTICE, right - left - 12)
  const noticeHeight = noticeLines.length * 4.2 + 6
  fill(PANEL)
  doc.rect(left, y + 15, right - left, noticeHeight, 'F')
  fill(GOLD)
  doc.rect(left, y + 15, 1.4, noticeHeight, 'F')
  doc.setFont('helvetica', 'italic')
  doc.setFontSize(8.5)
  color(INK)
  doc.text(noticeLines, left + 6, y + 15 + 5)

  y = drawTableHeader(y + 15 + noticeHeight + 4)

  // ---------- Rows ----------
  let rowsOnPage = 0
  let rowIndex = 0

  const startNewPage = () => {
    doc.addPage()
    y = drawLetterhead(false)
    y = drawTableHeader(y)
    rowsOnPage = 0
  }

  if (!offers.length) {
    doc.setFont('helvetica', 'italic')
    doc.setFontSize(10)
    color(MUTED)
    doc.text('There are no active offers at the moment.', left + 2, y + 10)
  }

  offers.forEach(offer => {
    const cells = COLUMNS.map(column => {
      const value = clean(offer[column.key]) || '-'
      const rtl = arabicReady && hasArabicScript(value)

      doc.setFont(rtl ? 'Vazirmatn' : 'helvetica', rtl ? 'normal' : column.bold ? 'bold' : 'normal')
      doc.setFontSize(8)

      return { column, value, rtl, lines: doc.splitTextToSize(value, column.width - 4) }
    })

    const rowHeight = Math.max(10, Math.max(...cells.map(cell => cell.lines.length)) * 3.7 + 5)

    if (rowsOnPage >= ROWS_PER_PAGE || y + rowHeight > bottomLimit) startNewPage()

    if (rowIndex % 2 === 1) {
      fill([250, 251, 253])
      doc.rect(left, y, right - left, rowHeight, 'F')
    }

    let x = left

    cells.forEach(({ column, rtl, lines }) => {
      const textY = y + 5.3

      if (rtl) {
        doc.setFont('Vazirmatn', 'normal')
        color(INK)
        doc.setFontSize(8)
        doc.text(lines, x + column.width - 2, textY, { align: 'right' })
      } else {
        doc.setFont('helvetica', column.bold ? 'bold' : 'normal')
        doc.setFontSize(8)
        color(column.key === 'reference' || column.key === 'product' ? NAVY : INK)
        doc.text(lines, x + 2, textY)
      }

      x += column.width
    })

    y += rowHeight
    stroke(LINE)
    doc.setLineWidth(0.2)
    doc.line(left, y, right, y)

    rowsOnPage += 1
    rowIndex += 1
  })

  // ---------- Footer on every page ----------
  const pageCount = doc.getNumberOfPages()

  for (let page = 1; page <= pageCount; page += 1) {
    doc.setPage(page)
    stroke(LINE)
    doc.setLineWidth(0.2)
    doc.line(left, pageHeight - 10, right, pageHeight - 10)
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(7)
    color(MUTED)
    doc.text(`Generated ${formatPdfDate(today.toISOString())} from ${COMPANY.website}`, left, pageHeight - 6)
    doc.text(`Page ${page} of ${pageCount}`, right, pageHeight - 6, { align: 'right' })
  }

  const stamp = today.toISOString().slice(0, 10)
  const fileName = `RedZorix-Available-Offers-${stamp}.pdf`

  if (options.returnBytes) return { fileName, bytes: doc.output('arraybuffer'), count: offers.length }

  doc.save(fileName)
  return { fileName, count: offers.length }
}
