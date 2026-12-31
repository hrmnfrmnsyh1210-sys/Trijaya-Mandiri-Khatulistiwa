/**
 * Tipe, konstanta, dan helper pencatatan muatan & slip gaji supir
 * yang dipakai bersama oleh server (API, validasi) dan aplikasi (halaman admin).
 */

export const CONTAINER_SIZES = ['20"', '40"', '45"'] as const
export type ContainerSize = (typeof CONTAINER_SIZES)[number]

export const CONTAINER_SIZE_LABELS: Record<ContainerSize, string> = {
  '20"': '20 Feet',
  '40"': '40 Feet',
  '45"': '45 Feet',
}

export const CONTAINER_SIZE_BADGE_CLASSES: Record<ContainerSize, string> = {
  '20"': 'bg-[#e8f3fb] text-[#1c6293]',
  '40"': 'bg-[#fff1d6] text-[#9a5b00]',
  '45"': 'bg-[#f5ebf7] text-[#7a338c]',
}

export const LOAD_PAYMENT_STATUSES = ['belum_dibayar', 'dibayar'] as const
export type LoadPaymentStatus = (typeof LOAD_PAYMENT_STATUSES)[number]

export const LOAD_PAYMENT_STATUS_LABELS: Record<LoadPaymentStatus, string> = {
  belum_dibayar: 'Belum Dibayar',
  dibayar: 'Sudah Dibayar',
}

export const LOAD_PAYMENT_STATUS_BADGE_CLASSES: Record<LoadPaymentStatus, string> = {
  belum_dibayar: 'bg-[#fff1d6] text-[#9a5b00]',
  dibayar: 'bg-brand-soft text-brand-dark',
}

export interface DriverLoadPhotoRecord {
  id: number
  loadId: number
  photoUrl: string
  fileName: string
  mimeType: string
  fileSize: number
  caption: string
  createdAt?: string | Date
}

export interface DriverLoanRecord {
  id: number
  loanDate: string
  driverName: string
  amount: number
  notes: string
  createdAt?: string | Date
  updatedAt?: string | Date
}

export interface DriverLoadRecord {
  id: number
  loadDate: string
  driverName: string
  containerSize: ContainerSize
  destination: string
  containerNo: string
  ownerName: string
  vehicleId: number | null
  vehiclePlateNumber: string
  driverFee: number
  paymentStatus: LoadPaymentStatus
  notes: string
  photoCount: number
  photos: DriverLoadPhotoRecord[]
  createdAt?: string | Date
  updatedAt?: string | Date
}

export interface DriverLoadSummaryByDriver {
  driverName: string
  totalTrips: number
  count20: number
  count40: number
  count45: number
  totalFee: number
  unpaidFee: number
  paidFee: number
}

export interface DriverSlipSummary {
  driverName: string
  totalTrips: number
  totalFee: number
  totalLoan: number
  netAmount: number
}

export interface DriverLoadListResponse {
  items: DriverLoadRecord[]
  summary: {
    totalTrips: number
    count20: number
    count40: number
    count45: number
    totalFee: number
    unpaidFee: number
    paidFee: number
    unpaidCount: number
    paidCount: number
  }
  byDriver: DriverLoadSummaryByDriver[]
  drivers: string[]
}

const DAY_NAMES_ID = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu']

/** Mengembalikan nama hari Bahasa Indonesia dari tanggal ISO (YYYY-MM-DD). */
export function formatDayNameId(isoDate: string): string {
  if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return ''
  const [y, m, d] = isoDate.split('-').map(Number)
  const date = new Date(y!, (m || 1) - 1, d || 1)
  return DAY_NAMES_ID[date.getDay()] || ''
}

/** Normalisasi input ukuran kontainer menjadi '20"', '40"', atau '45"'. */
export function normalizeContainerSize(value: string): ContainerSize {
  const cleaned = String(value || '').trim().toLowerCase()
  if (cleaned.includes('45')) return '45"'
  if (cleaned.includes('40')) return '40"'
  return '20"'
}

export interface ParsedWaLoadRow {
  driverName: string
  containerSize: ContainerSize
  destination: string
}

/**
 * Mengurai teks daftar muatan dari WhatsApp, misalnya:
 * Roy
 * 40"sintang
 *
 * Toni
 * 20"skw
 *
 * Elsa
 * 20"iap
 * 20"bp wendy
 */
export function parseWaLoadText(raw: string): ParsedWaLoadRow[] {
  const lines = String(raw || '')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)

  const results: ParsedWaLoadRow[] = []
  let currentDriver = ''
  const itemPattern = /^(20|40|45)\s*(?:"|''|”|″|ft|feet|kaki)?\s*(.+)$/i

  for (const line of lines) {
    // Lewati baris judul seperti "Muatan senin"
    if (/^muatan\b/i.test(line)) continue

    const match = line.match(itemPattern)
    if (match && match[1] && match[2]) {
      const size = normalizeContainerSize(match[1])
      const destination = match[2].replace(/^[-:–—\s]+/, '').trim()
      if (destination) {
        results.push({
          driverName: currentDriver || 'Tanpa Nama',
          containerSize: size,
          destination,
        })
      }
      continue
    }

    // Baris tanpa awalan 20/40/45 dianggap nama supir
    currentDriver = line.replace(/[:\-]+$/, '').trim()
  }

  return results
}

function escapeCsvCell(value: string | number | null | undefined): string {
  const str = value == null ? '' : String(value)
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`
  }
  return str
}

/** Buat konten CSV dari daftar muatan & gaji supir. */
export function buildLoadsCsv(items: DriverLoadRecord[]): string {
  const headers = [
    'Tanggal',
    'Hari',
    'Supir',
    'Ukuran Kontainer',
    'Tujuan',
    'No. Kontainer',
    'Pemilik',
    'Armada',
    'Biaya Supir',
    'Status Pembayaran',
    'Catatan',
  ]
  const rows = items.map((item) => [
    item.loadDate,
    formatDayNameId(item.loadDate),
    item.driverName,
    item.containerSize,
    item.destination,
    item.containerNo,
    item.ownerName,
    item.vehiclePlateNumber,
    item.driverFee,
    LOAD_PAYMENT_STATUS_LABELS[item.paymentStatus] || item.paymentStatus,
    item.notes,
  ])
  return [headers, ...rows].map((row) => row.map(escapeCsvCell).join(',')).join('\r\n')
}
