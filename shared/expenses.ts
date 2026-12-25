/**
 * Tipe, konstanta, dan helper pencatatan pengeluaran kendaraan yang dipakai
 * bersama oleh server (API, validasi) dan aplikasi (halaman admin).
 */

export const EXPENSE_CATEGORIES = [
  'bbm',
  'servis',
  'oli',
  'ban',
  'sparepart',
  'tol',
  'uang_jalan',
  'pajak',
  'asuransi',
  'lainnya',
] as const

export type ExpenseCategory = (typeof EXPENSE_CATEGORIES)[number]

export const EXPENSE_CATEGORY_LABELS: Record<ExpenseCategory, string> = {
  bbm: 'BBM / Solar',
  servis: 'Servis & Perbaikan',
  oli: 'Oli & Pelumas',
  ban: 'Ban & Tambal Ban',
  sparepart: 'Suku Cadang',
  tol: 'Tol / Parkir / Retribusi',
  uang_jalan: 'Uang Jalan / Sopir',
  pajak: 'Pajak / STNK / KIR',
  asuransi: 'Asuransi',
  lainnya: 'Lainnya',
}

export const EXPENSE_CATEGORY_BADGE_CLASSES: Record<ExpenseCategory, string> = {
  bbm: 'bg-[#fff1d6] text-[#9a5b00]',
  servis: 'bg-[#fdecec] text-[#b42318]',
  oli: 'bg-[#f4efe6] text-[#6b4f2a]',
  ban: 'bg-black/[0.07] text-ink',
  sparepart: 'bg-[#eef2fb] text-[#3f5aa6]',
  tol: 'bg-[#e8f3fb] text-[#1c6293]',
  uang_jalan: 'bg-brand-soft text-brand-dark',
  pajak: 'bg-[#f5ebf7] text-[#7a338c]',
  asuransi: 'bg-[#e8f3e6] text-[#3f6b3a]',
  lainnya: 'bg-black/[0.06] text-ink-soft',
}

export const EXPENSE_CATEGORY_BAR_CLASSES: Record<ExpenseCategory, string> = {
  bbm: 'bg-[#e09100]',
  servis: 'bg-[#d92d20]',
  oli: 'bg-[#946c38]',
  ban: 'bg-ink',
  sparepart: 'bg-[#3f5aa6]',
  tol: 'bg-[#1c6293]',
  uang_jalan: 'bg-brand',
  pajak: 'bg-[#8d3aa3]',
  asuransi: 'bg-[#3f6b3a]',
  lainnya: 'bg-ink-mute',
}

export const VEHICLE_TYPE_SUGGESTIONS = [
  'Trailer / Kontainer',
  'Tronton',
  'Fuso',
  'CDD (Colt Diesel Double)',
  'CDE (Colt Diesel Engkel)',
  'Dump Truck',
  'Pickup / Box',
  'Lainnya',
] as const

export interface VehicleRecord {
  id: number
  plateNumber: string
  name: string
  type: string
  driverName: string
  notes: string
  isActive: boolean
  expenseCount: number
  totalExpense: number
  createdAt?: string | Date
  updatedAt?: string | Date
}

export interface VehicleExpenseRecord {
  id: number
  vehicleId: number
  vehiclePlateNumber: string
  vehicleName: string
  expenseDate: string
  category: ExpenseCategory
  amount: number
  odometer: number | null
  driverName: string
  vendor: string
  description: string
  notes: string
  createdAt?: string | Date
  updatedAt?: string | Date
}

export interface ExpenseCategoryTotal {
  category: ExpenseCategory
  label: string
  total: number
  count: number
}

export interface ExpenseListResponse {
  items: VehicleExpenseRecord[]
  summary: {
    totalAmount: number
    totalCount: number
    currentMonthAmount: number
    currentMonthCount: number
    topCategory: ExpenseCategoryTotal | null
    byCategory: ExpenseCategoryTotal[]
  }
}

/** Format bulan saat ini dalam format YYYY-MM menurut waktu lokal. */
export function currentMonthIso(now: Date = new Date()): string {
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  return `${year}-${month}`
}

/** Normalisasi nomor polisi menjadi huruf kapital dengan spasi rapi. */
export function normalizePlateNumber(value: string): string {
  return String(value || '')
    .trim()
    .toUpperCase()
    .replace(/\s+/g, ' ')
}

/** Escape satu nilai sel CSV. */
function escapeCsvCell(value: string | number | null | undefined): string {
  const str = value == null ? '' : String(value)
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`
  }
  return str
}

/** Buat konten CSV dari daftar pengeluaran kendaraan. */
export function buildExpensesCsv(items: VehicleExpenseRecord[]): string {
  const headers = [
    'Tanggal',
    'No. Polisi',
    'Kendaraan',
    'Kategori',
    'Nominal',
    'Odometer (km)',
    'Sopir',
    'Vendor / Bengkel / SPBU',
    'Uraian',
    'Catatan',
  ]
  const rows = items.map((item) => [
    item.expenseDate,
    item.vehiclePlateNumber,
    item.vehicleName,
    EXPENSE_CATEGORY_LABELS[item.category] || item.category,
    item.amount,
    item.odometer ?? '',
    item.driverName,
    item.vendor,
    item.description,
    item.notes,
  ])
  return [headers, ...rows].map((row) => row.map(escapeCsvCell).join(',')).join('\r\n')
}
