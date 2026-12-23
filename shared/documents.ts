/**
 * Tipe, konstanta, dan helper dokumen (Penawaran & Invoice) yang dipakai
 * bersama oleh server (API, validasi, perhitungan total) dan aplikasi
 * (form admin, daftar dokumen, halaman cetak).
 */

export const DOCUMENT_TYPES = ['penawaran', 'invoice'] as const
export type DocumentType = (typeof DOCUMENT_TYPES)[number]

export const QUOTATION_STATUSES = ['draft', 'terkirim', 'disetujui', 'ditolak'] as const
export type QuotationStatus = (typeof QUOTATION_STATUSES)[number]

export const INVOICE_STATUSES = ['belum_bayar', 'sebagian', 'lunas', 'batal'] as const
export type InvoiceStatus = (typeof INVOICE_STATUSES)[number]

export type DocumentStatus = QuotationStatus | InvoiceStatus

export const DOCUMENT_STATUSES: Record<DocumentType, readonly DocumentStatus[]> = {
  penawaran: QUOTATION_STATUSES,
  invoice: INVOICE_STATUSES,
}

export const ALL_DOCUMENT_STATUSES = [
  ...QUOTATION_STATUSES,
  ...INVOICE_STATUSES,
] as const

export const DOCUMENT_TYPE_LABELS: Record<DocumentType, string> = {
  penawaran: 'Penawaran',
  invoice: 'Invoice',
}

export const DOCUMENT_STATUS_LABELS: Record<DocumentStatus, string> = {
  draft: 'Draft',
  terkirim: 'Terkirim',
  disetujui: 'Disetujui',
  ditolak: 'Ditolak',
  belum_bayar: 'Belum Bayar',
  sebagian: 'Dibayar Sebagian',
  lunas: 'Lunas',
  batal: 'Batal',
}

/** Satu baris item dokumen. */
export interface DocumentItem {
  /** Tanggal pengiriman (YYYY-MM-DD), dipakai pada invoice. */
  date: string
  /** Nomor kontainer / nomor kontrak, dipakai pada invoice. */
  containerNo: string
  /** Uraian (penawaran) atau Tujuan (invoice). */
  description: string
  /** Keterangan tambahan / detail armada. */
  detail: string
  qty: number
  unit: string
  unitPrice: number
}

export interface DocumentRecord {
  id: number
  type: DocumentType
  number: string
  docDate: string
  status: DocumentStatus
  customerId: number | null
  customerName: string
  customerAttn: string
  customerAddress: string
  customerPhone: string
  customerEmail: string
  subject: string
  intro: string
  closing: string
  notes: string
  items: DocumentItem[]
  subtotal: number
  discount: number
  taxPercent: number
  taxAmount: number
  total: number
  paidAmount: number
  sourceQuotationId: number | null
  sourceQuotationNumber: string | null
  convertedInvoiceId: number | null
  convertedInvoiceNumber: string | null
  createdAt: string | Date
  updatedAt: string | Date
}

export interface DocumentSummary {
  id: number
  type: DocumentType
  number: string
  docDate: string
  status: DocumentStatus
  customerId: number | null
  customerName: string
  customerAttn: string
  customerPhone: string
  subject: string
  itemCount: number
  total: number
  paidAmount: number
  sourceQuotationId: number | null
  sourceQuotationNumber: string | null
  convertedInvoiceId: number | null
  convertedInvoiceNumber: string | null
  createdAt: string | Date
}

export interface CustomerRecord {
  id: number
  name: string
  contactName: string
  phone: string
  email: string
  address: string
  notes: string
  createdAt?: string | Date
  updatedAt?: string | Date
}

export interface DocumentTotals {
  subtotal: number
  discount: number
  taxPercent: number
  taxAmount: number
  total: number
}

const round2 = (value: number) => Math.round((Number.isFinite(value) ? value : 0) * 100) / 100

/** Hitung subtotal, diskon, PPN, dan total dari item dokumen. */
export function computeDocumentTotals(
  items: Pick<DocumentItem, 'qty' | 'unitPrice'>[],
  discount: number,
  taxPercent: number,
): DocumentTotals {
  const subtotal = round2(
    items.reduce(
      (sum, item) => sum + (Number(item.qty) || 0) * (Number(item.unitPrice) || 0),
      0,
    ),
  )
  const safeDiscount = Math.min(Math.max(round2(discount), 0), subtotal)
  const safeTaxPercent = Math.min(Math.max(round2(taxPercent), 0), 100)
  const taxAmount = round2(((subtotal - safeDiscount) * safeTaxPercent) / 100)
  const total = round2(subtotal - safeDiscount + taxAmount)
  return { subtotal, discount: safeDiscount, taxPercent: safeTaxPercent, taxAmount, total }
}

export function createEmptyDocumentItem(): DocumentItem {
  return {
    date: '',
    containerNo: '',
    description: '',
    detail: '',
    qty: 1,
    unit: '',
    unitPrice: 0,
  }
}

/* ------------------------------------------------------------------ */
/* Format angka & tanggal                                              */
/* ------------------------------------------------------------------ */

export function formatNumberId(value: number, maxDecimals = 0): string {
  return new Intl.NumberFormat('id-ID', {
    minimumFractionDigits: 0,
    maximumFractionDigits: maxDecimals,
  }).format(Number.isFinite(value) ? value : 0)
}

export function formatRupiah(value: number): string {
  const n = round2(Number(value) || 0)
  const hasFraction = Math.abs(n % 1) > 0.0001
  const formatted = new Intl.NumberFormat('id-ID', {
    minimumFractionDigits: hasFraction ? 2 : 0,
    maximumFractionDigits: hasFraction ? 2 : 0,
  }).format(n)
  return `Rp ${formatted}`
}

export const BULAN_INDONESIA = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
] as const

const ROMAN_MONTHS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'] as const

export function romanMonth(month: number): string {
  return ROMAN_MONTHS[Math.min(Math.max(Math.trunc(month), 1), 12) - 1] || 'I'
}

/** '2026-12-22' -> '22 Desember 2026' */
export function formatDateId(value: string): string {
  const [year, month, day] = String(value || '').split('-').map(Number)
  if (!year || !month || !day) return value || '-'
  return `${String(day).padStart(2, '0')} ${BULAN_INDONESIA[month - 1] || ''} ${year}`.trim()
}

/** '2026-12-02' -> '02-12-26' */
export function formatDateShort(value: string): string {
  const [year, month, day] = String(value || '').split('-')
  if (!year || !month || !day) return value || '-'
  return `${day}-${month}-${year.slice(-2)}`
}

/** Tanggal hari ini dalam format YYYY-MM-DD menurut waktu lokal. */
export function todayIso(now: Date = new Date()): string {
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

/* ------------------------------------------------------------------ */
/* Penomoran dokumen                                                   */
/* ------------------------------------------------------------------ */

/**
 * Format nomor otomatis:
 * - Penawaran: 001/TJMK/XII/2026
 * - Invoice  : 001/INV/TJMK/2026
 */
export function buildDocumentNumber(
  type: DocumentType,
  sequence: number,
  prefix: string,
  date: Date | string = new Date(),
): string {
  let year: number
  let month: number
  if (typeof date === 'string') {
    const [y, m] = date.split('-').map(Number)
    year = y || new Date().getFullYear()
    month = m || new Date().getMonth() + 1
  } else {
    year = date.getFullYear()
    month = date.getMonth() + 1
  }
  const code = (prefix || 'TJMK').trim().toUpperCase() || 'TJMK'
  const seq = String(Math.max(Math.trunc(sequence), 1)).padStart(3, '0')
  return type === 'invoice' ? `${seq}/INV/${code}/${year}` : `${seq}/${code}/${romanMonth(month)}/${year}`
}

/** Ambil nomor urut awal dari sebuah nomor dokumen (mis. "019/INV/TJMK/2026" -> 19). */
export function parseDocumentSequence(number: string): number {
  const match = String(number || '').trim().match(/^(\d+)/)
  return match ? Number(match[1]) : 0
}

/* ------------------------------------------------------------------ */
/* Terbilang                                                           */
/* ------------------------------------------------------------------ */

const ANGKA_TERBILANG = [
  '',
  'Satu',
  'Dua',
  'Tiga',
  'Empat',
  'Lima',
  'Enam',
  'Tujuh',
  'Delapan',
  'Sembilan',
  'Sepuluh',
  'Sebelas',
]

function terbilangInt(value: number): string {
  if (value < 12) return ANGKA_TERBILANG[value] || ''
  if (value < 20) return `${terbilangInt(value - 10)} Belas`
  if (value < 100) {
    const tens = Math.floor(value / 10)
    const rest = value % 10
    return `${ANGKA_TERBILANG[tens]} Puluh${rest ? ` ${terbilangInt(rest)}` : ''}`
  }
  if (value < 200) return `Seratus${value - 100 ? ` ${terbilangInt(value - 100)}` : ''}`
  if (value < 1000) {
    const hundreds = Math.floor(value / 100)
    const rest = value % 100
    return `${ANGKA_TERBILANG[hundreds]} Ratus${rest ? ` ${terbilangInt(rest)}` : ''}`
  }
  if (value < 2000) return `Seribu${value - 1000 ? ` ${terbilangInt(value - 1000)}` : ''}`
  if (value < 1_000_000) {
    const thousands = Math.floor(value / 1000)
    const rest = value % 1000
    return `${terbilangInt(thousands)} Ribu${rest ? ` ${terbilangInt(rest)}` : ''}`
  }
  if (value < 1_000_000_000) {
    const millions = Math.floor(value / 1_000_000)
    const rest = value % 1_000_000
    return `${terbilangInt(millions)} Juta${rest ? ` ${terbilangInt(rest)}` : ''}`
  }
  if (value < 1_000_000_000_000) {
    const billions = Math.floor(value / 1_000_000_000)
    const rest = value % 1_000_000_000
    return `${terbilangInt(billions)} Miliar${rest ? ` ${terbilangInt(rest)}` : ''}`
  }
  const trillions = Math.floor(value / 1_000_000_000_000)
  const rest = value % 1_000_000_000_000
  return `${terbilangInt(trillions)} Triliun${rest ? ` ${terbilangInt(rest)}` : ''}`
}

/** 34100000 -> "Tiga Puluh Empat Juta Seratus Ribu Rupiah" */
export function terbilangRupiah(value: number): string {
  const amount = Math.floor(Math.abs(Number(value) || 0))
  if (amount === 0) return 'Nol Rupiah'
  return `${terbilangInt(amount).replace(/\s+/g, ' ').trim()} Rupiah`
}

/* ------------------------------------------------------------------ */
/* Teks bawaan surat penawaran                                         */
/* ------------------------------------------------------------------ */

export const DEFAULT_QUOTE_SUBJECT = 'Surat Penawaran Jasa Trucking'

export function buildQuoteIntro(companyName: string, customerName: string): string {
  const company = companyName || 'PT Trijaya Mandiri Khatulistiwa'
  const customer = customerName?.trim() || 'perusahaan Anda'
  return `Bersama surat ini, ${company} menyampaikan penawaran jasa angkutan trucking untuk kebutuhan ${customer} dengan rincian sebagai berikut:`
}

export function buildQuoteClosing(customerName: string): string {
  const customer = customerName?.trim() || 'perusahaan Anda'
  return `Demikian surat penawaran ini kami sampaikan. Besar harapan kami dapat menjalin kerja sama yang baik dengan ${customer}. Atas perhatian dan kepercayaan Bapak/Ibu, kami ucapkan terima kasih.`
}

/* ------------------------------------------------------------------ */
/* Pesan WhatsApp                                                      */
/* ------------------------------------------------------------------ */

export function buildDocumentWhatsappMessage(
  doc: Pick<
    DocumentRecord,
    'type' | 'number' | 'docDate' | 'subject' | 'customerName' | 'customerAttn' | 'total' | 'status' | 'paidAmount'
  >,
  companyName: string,
): string {
  const company = companyName || 'PT Trijaya Mandiri Khatulistiwa'
  const total = formatRupiah(doc.total)
  if (doc.type === 'penawaran') {
    const greeting = [doc.customerAttn, doc.customerName].filter(Boolean).join(' ').trim()
    const lines = [
      `Halo ${greeting || 'Bapak/Ibu'},`,
      '',
      `Berikut kami sampaikan penawaran dari ${company}.`,
      '',
      `Nomor: ${doc.number}`,
      `Tanggal: ${formatDateId(doc.docDate)}`,
      ...(doc.subject ? [`Hal: ${doc.subject}`] : []),
      `Total penawaran: ${total}`,
      '',
      'Rincian lengkap terlampir. Kami siap membantu untuk informasi lebih lanjut. Terima kasih.',
    ]
    return lines.join('\n')
  }

  const lines = [
    `Halo ${doc.customerName || 'Bapak/Ibu'},`,
    '',
    `Berikut kami sampaikan invoice dari ${company}.`,
    '',
    `Nomor: ${doc.number}`,
    `Tanggal: ${formatDateId(doc.docDate)}`,
    `Total tagihan: ${total}`,
  ]
  if (doc.status === 'lunas') {
    lines.push('Status: LUNAS')
  } else if (doc.status === 'sebagian') {
    lines.push(
      `Status: Dibayar sebagian (${formatRupiah(doc.paidAmount)}), sisa ${formatRupiah(Math.max(doc.total - doc.paidAmount, 0))}`,
    )
  } else if (doc.status === 'batal') {
    lines.push('Status: Dibatalkan')
  } else {
    lines.push('Status: Belum bayar')
  }
  lines.push('', 'Rincian lengkap terlampir. Terima kasih.')
  return lines.join('\n')
}

export function buildWhatsappLink(phone: string, message: string): string {
  const digits = (phone || '').replace(/\D/g, '')
  if (!digits) return ''
  const normalized = digits.startsWith('0') ? `62${digits.slice(1)}` : digits
  return `https://wa.me/${normalized}?text=${encodeURIComponent(message)}`
}
