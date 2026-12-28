/**
 * Tipe, konstanta, dan helper fitur Muatan & Gaji Supir yang dipakai
 * bersama oleh server dan aplikasi.
 */

export const WAGE_STATUSES = ['belum_dibayar', 'dibayar'] as const
export type WageStatus = (typeof WAGE_STATUSES)[number]

export const WAGE_STATUS_LABELS: Record<WageStatus, string> = {
  belum_dibayar: 'Belum Dibayar',
  dibayar: 'Sudah Dibayar',
}

export const WAGE_STATUS_BADGE_CLASSES: Record<WageStatus, string> = {
  belum_dibayar: 'bg-[#fff1d6] text-[#9a5b00]',
  dibayar: 'bg-[#e8f3e6] text-[#3f6b3a]',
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

export interface DriverLoadRecord {
  id: number
  loadDate: string
  vehicleId: number | null
  vehiclePlateNumber: string
  vehicleName: string
  driverName: string
  containerNo: string
  customerName: string
  origin: string
  destination: string
  cargoDesc: string
  driverWage: number
  roadMoney: number
  wageStatus: WageStatus
  paidDate: string
  proofJobId: number | null
  notes: string
  photoCount: number
  photos: DriverLoadPhotoRecord[]
  createdAt?: string | Date
  updatedAt?: string | Date
}

export interface DriverWageSummary {
  driverName: string
  loadCount: number
  totalWage: number
  unpaidWage: number
  paidWage: number
  totalRoadMoney: number
}

export interface DriverLoadListResponse {
  items: DriverLoadRecord[]
  summary: {
    totalLoads: number
    totalDriverWage: number
    paidWage: number
    unpaidWage: number
    totalRoadMoney: number
    byDriver: DriverWageSummary[]
  }
}
