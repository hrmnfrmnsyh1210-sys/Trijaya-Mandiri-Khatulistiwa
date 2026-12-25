/**
 * Tipe, konstanta, dan helper bukti foto kontainer (POD) yang dipakai
 * bersama oleh server dan aplikasi.
 */

export const PROOF_STAGES = [
  'sebelum_muat',
  'muat_segel',
  'tiba_bongkar',
  'surat_jalan',
  'lainnya',
] as const

export type ProofStage = (typeof PROOF_STAGES)[number]

export const PROOF_STAGE_LABELS: Record<ProofStage, string> = {
  sebelum_muat: 'Sebelum Muat / Kosong',
  muat_segel: 'Muat & Segel Kontainer',
  tiba_bongkar: 'Tiba & Bongkar',
  surat_jalan: 'Surat Jalan / Tanda Tangan',
  lainnya: 'Lainnya',
}

export const PROOF_STAGE_BADGE_CLASSES: Record<ProofStage, string> = {
  sebelum_muat: 'bg-[#eef2fb] text-[#3f5aa6]',
  muat_segel: 'bg-[#fff1d6] text-[#9a5b00]',
  tiba_bongkar: 'bg-brand-soft text-brand-dark',
  surat_jalan: 'bg-[#e8f3e6] text-[#3f6b3a]',
  lainnya: 'bg-black/[0.06] text-ink-soft',
}

export const PROOF_JOB_STATUSES = ['aktif', 'selesai'] as const
export type ProofJobStatus = (typeof PROOF_JOB_STATUSES)[number]

export const PROOF_JOB_STATUS_LABELS: Record<ProofJobStatus, string> = {
  aktif: 'Aktif',
  selesai: 'Selesai',
}

/**
 * Batas maksimal akurasi GPS (dalam meter) agar lokasi dianggap cukup presisi.
 * Idealnya <= 50 m; di atas batas ini sopir diminta tunggu sinyal GPS lebih baik.
 */
export const MAX_GPS_ACCURACY_METERS = 150
export const IDEAL_GPS_ACCURACY_METERS = 50

export interface ProofPhotoRecord {
  id: number
  jobId: number
  stage: ProofStage
  photoUrl: string
  mimeType: string
  fileSize: number
  latitude: number
  longitude: number
  accuracyMeters: number
  capturedAt: string
  notes: string
  createdAt?: string | Date
}

export interface ProofJobRecord {
  id: number
  token: string
  shareToken: string
  containerNo: string
  vehicleId: number | null
  vehiclePlateNumber: string
  vehicleName: string
  driverName: string
  driverPhone: string
  customerName: string
  origin: string
  destination: string
  status: ProofJobStatus
  notes: string
  photoCount: number
  photos: ProofPhotoRecord[]
  createdAt?: string | Date
  updatedAt?: string | Date
}

export interface PublicProofJobView {
  containerNo: string
  vehiclePlateNumber: string
  vehicleName: string
  driverName: string
  customerName: string
  origin: string
  destination: string
  status: ProofJobStatus
  notes: string
  photos: ProofPhotoRecord[]
}

/** Format koordinat Google Maps. */
export function buildGoogleMapsUrl(lat: number, lng: number): string {
  return `https://www.google.com/maps?q=${encodeURIComponent(`${lat},${lng}`)}`
}

/** Format waktu ISO menjadi waktu Indonesia yang mudah dibaca (dd MMM yyyy HH:mm:ss). */
export function formatProofTimestamp(iso: string): string {
  if (!iso) return '-'
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return iso
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    timeZoneName: 'short',
  }).format(date)
}

/** Pesan WhatsApp untuk mengirim link upload ke sopir. */
export function buildDriverProofWhatsappMessage(
  job: Pick<ProofJobRecord, 'containerNo' | 'vehiclePlateNumber' | 'driverName' | 'origin' | 'destination'>,
  uploadUrl: string,
  companyName: string,
): string {
  const company = companyName || 'PT Trijaya Mandiri Khatulistiwa'
  const lines = [
    `Halo ${job.driverName || 'Sopir'},`,
    '',
    `Silakan kirim bukti foto kontainer melalui tautan berikut (${company}):`,
    `No. Kontainer: ${job.containerNo}`,
    ...(job.vehiclePlateNumber ? [`Armada: ${job.vehiclePlateNumber}`] : []),
    ...(job.origin || job.destination ? [`Rute: ${job.origin || '-'} → ${job.destination || '-'}`] : []),
    '',
    `Link upload: ${uploadUrl}`,
    '',
    'Penting: Aktifkan izin Lokasi Presisi (GPS) di HP Anda sebelum mengirim foto.',
  ]
  return lines.join('\n')
}

/** Pesan WhatsApp untuk mengirim link lihat bukti foto (read-only) ke pelanggan. */
export function buildCustomerProofWhatsappMessage(
  job: Pick<ProofJobRecord, 'containerNo' | 'customerName' | 'origin' | 'destination' | 'photoCount'>,
  viewUrl: string,
  companyName: string,
): string {
  const company = companyName || 'PT Trijaya Mandiri Khatulistiwa'
  const lines = [
    `Halo ${job.customerName || 'Bapak/Ibu'},`,
    '',
    `Berikut tautan bukti dokumentasi foto kontainer dari ${company}:`,
    `No. Kontainer: ${job.containerNo}`,
    ...(job.origin || job.destination ? [`Rute: ${job.origin || '-'} → ${job.destination || '-'}`] : []),
    `Jumlah foto: ${job.photoCount} foto`,
    '',
    `Lihat bukti foto & lokasi: ${viewUrl}`,
    '',
    'Terima kasih atas kepercayaan Anda.',
  ]
  return lines.join('\n')
}
