// Pieces shared by the offer PDFs: company details, colors, the logo and the Persian/Arabic font.

export const COMPANY = {
  name: 'RED ZORIX OIL TRADING LLC',
  tagline: 'ENERGY \u00B7 TRADE \u00B7 PARTNERSHIP',
  website: 'redzorix.com',
  email: 'info@redzorix.com',
  whatsapp: '+971 58 527 9898'
}

const LOGO_URL = 'https://raw.githubusercontent.com/Afghanzai1/Red-Zorix-Website/main/IMG_3790.jpeg'

export const NAVY = [32, 59, 93]
export const INK = [31, 41, 55]
export const GOLD = [189, 152, 85]
export const MUTED = [100, 116, 139]
export const LINE = [226, 231, 238]
export const PANEL = [246, 248, 251]

const ARABIC_SCRIPT = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/
export const hasArabicScript = value => ARABIC_SCRIPT.test(String(value ?? ''))

// The built-in PDF fonts only cover Latin letters. Persian and Arabic use the embedded font;
// any other script is shown as "?".
export const makeClean = allowArabic => value => String(value ?? '')
  .replace(/[\u2018\u2019]/g, "'")
  .replace(/[\u201C\u201D]/g, '"')
  .replace(allowArabic
    ? /[^\x20-\x7E\u00A0-\u00FF\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF\u200C\u200D]/g
    : /[^\x20-\x7E\u00A0-\u00FF]/g, '?')
  .trim()

export const formatPdfDate = value => {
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
export async function loadLogo(logoDataUrl) {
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

// Adds the Persian/Arabic font to the document. Returns false if it could not be loaded.
export async function registerArabicFont(doc) {
  try {
    const { VAZIRMATN_BOLD_BASE64 } = await import('./fonts/vazirmatnBold.js')
    doc.addFileToVFS('Vazirmatn-Bold.ttf', VAZIRMATN_BOLD_BASE64)
    doc.addFont('Vazirmatn-Bold.ttf', 'Vazirmatn', 'normal', undefined, 'Identity-H')
    return true
  } catch (error) {
    return false
  }
}
