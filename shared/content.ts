/**
 * Konten bawaan situs. Dipakai bersama oleh server (fallback & seed) dan
 * aplikasi (state awal sebelum data dari TiDB selesai dimuat).
 */

export const SERVICE_ICON_NAMES = ['truck', 'package', 'container', 'ship'] as const
export const STEP_ICON_NAMES = ['message', 'calendar', 'truck', 'package'] as const
export const ADVANTAGE_ICON_NAMES = ['shield', 'route', 'clock', 'message'] as const

export type ServiceIconName = (typeof SERVICE_ICON_NAMES)[number]
export type StepIconName = (typeof STEP_ICON_NAMES)[number]
export type AdvantageIconName = (typeof ADVANTAGE_ICON_NAMES)[number]

export interface SiteSettings {
  companyName: string
  tagline: string
  whatsappNumber: string
  email: string
  address: string
  workingHours: string
  heroShipUrl: string
  // Kop surat & dokumen (penawaran / invoice)
  npwp: string
  letterheadAddress: string
  letterheadPhone: string
  letterheadEmail: string
  city: string
  signerName: string
  signerTitle: string
  bankName: string
  bankAccountNumber: string
  bankAccountName: string
  documentPrefix: string
  // Visibilitas menu sidebar admin (JSON array of route paths)
  hiddenAdminMenus: string
}

export interface ServiceContent {
  id: number
  number: string
  title: string
  tag: string
  description: string
  icon: ServiceIconName
  featured: boolean
  sortOrder: number
  isActive: boolean
}

export interface ProcessStepContent {
  id: number
  number: string
  title: string
  description: string
  icon: StepIconName
  featured: boolean
  sortOrder: number
  isActive: boolean
}

export interface AdvantageContent {
  id: number
  number: string
  title: string
  description: string
  icon: AdvantageIconName
  sortOrder: number
  isActive: boolean
}

export interface SiteContent {
  settings: SiteSettings
  services: ServiceContent[]
  steps: ProcessStepContent[]
  advantages: AdvantageContent[]
}

export const SETTING_KEYS = [
  'companyName',
  'tagline',
  'whatsappNumber',
  'email',
  'address',
  'workingHours',
  'heroShipUrl',
  'npwp',
  'letterheadAddress',
  'letterheadPhone',
  'letterheadEmail',
  'city',
  'signerName',
  'signerTitle',
  'bankName',
  'bankAccountNumber',
  'bankAccountName',
  'documentPrefix',
  'hiddenAdminMenus',
] as const

export type SettingKey = (typeof SETTING_KEYS)[number]

export const DEFAULT_SETTINGS: SiteSettings = {
  companyName: 'PT Trijaya Mandiri Khatulistiwa',
  tagline: 'PT Trijaya Mandiri Khatulistiwa melayani pengiriman barang di Kalimantan Barat.',
  whatsappNumber: '085705041136',
  email: '[EMAIL]',
  address: '[ALAMAT]',
  workingHours: '[JAM KERJA]',
  heroShipUrl: '/images/hero-trijaya-hub-v2.png',
  npwp: '266643907707000',
  letterheadAddress:
    'Jl. Budi Utomo Komp. Purnajaya I No. 28, Kel. Siantan Hilir, Pontianak Utara – Kalimantan Barat',
  letterheadPhone: '+6289694519981',
  letterheadEmail: 'trijayamandirikhatulistiwa277@gmail.com',
  city: 'Pontianak',
  signerName: 'Rido Alfa Rizki',
  signerTitle: 'Direktur Utama',
  bankName: 'BCA',
  bankAccountNumber: '3470217650',
  bankAccountName: 'Rido Alfa Rizki',
  documentPrefix: 'TJMK',
  hiddenAdminMenus: '[]',
}

export const ADMIN_TOGGLEABLE_MENU_GROUPS = [
  {
    title: 'Dokumen & Pelanggan',
    items: [
      { to: '/admin/penawaran', label: 'Penawaran' },
      { to: '/admin/invoice', label: 'Invoice' },
      { to: '/admin/invoice/laporan', label: 'Laporan Invoice' },
      { to: '/admin/pelanggan', label: 'Pelanggan' },
    ],
  },
  {
    title: 'Operasional & Armada',
    items: [
      { to: '/admin/muatan', label: 'Muatan' },
      { to: '/admin/muatan/slip', label: 'Slip Gaji Supir' },
      { to: '/admin/bukti-kontainer', label: 'Bukti Kontainer' },
      { to: '/admin/pengeluaran', label: 'Pengeluaran Kendaraan' },
      { to: '/admin/pengeluaran/laporan', label: 'Laporan Pengeluaran' },
      { to: '/admin/kendaraan', label: 'Armada Kendaraan' },
    ],
  },
  {
    title: 'Kelola Situs',
    items: [
      { to: '/admin/layanan', label: 'Layanan' },
      { to: '/admin/proses', label: 'Proses Pengiriman' },
      { to: '/admin/keunggulan', label: 'Keunggulan' },
      { to: '/admin/pesan', label: 'Pesan Masuk' },
    ],
  },
] as const

export function parseHiddenAdminMenus(raw?: string | null): string[] {
  if (!raw) return []
  try {
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.filter((item): item is string => typeof item === 'string' && item.startsWith('/admin/'))
  } catch {
    return []
  }
}

export const DEFAULT_SERVICES: ServiceContent[] = [
  {
    id: 1,
    number: '01',
    title: 'Pengiriman Darat',
    tag: 'Distribusi darat',
    description:
      'Pengiriman barang antarkota maupun antar-gudang di Kalimantan Barat dengan jadwal yang disepakati bersama.',
    icon: 'truck',
    featured: true,
    sortOrder: 1,
    isActive: true,
  },
  {
    id: 2,
    number: '02',
    title: 'Distribusi Barang',
    tag: 'Bisnis & perorangan',
    description:
      'Penanganan muatan secara teratur, dari proses pemuatan hingga serah terima di lokasi tujuan.',
    icon: 'package',
    featured: false,
    sortOrder: 2,
    isActive: true,
  },
  {
    id: 3,
    number: '03',
    title: 'Muatan Kontainer',
    tag: 'Kontainer & trailer',
    description:
      'Koordinasi pemindahan kontainer dari area pelabuhan ke armada trailer dengan prosedur yang terukur.',
    icon: 'container',
    featured: false,
    sortOrder: 3,
    isActive: true,
  },
  {
    id: 4,
    number: '04',
    title: 'Koordinasi Jalur Laut',
    tag: 'Konektivitas laut',
    description:
      'Bantuan koordinasi pengiriman dari dan ke Kalimantan Barat melalui jalur laut sesuai jadwal keberangkatan.',
    icon: 'ship',
    featured: false,
    sortOrder: 4,
    isActive: true,
  },
]

export const DEFAULT_STEPS: ProcessStepContent[] = [
  {
    id: 1,
    number: '01',
    title: 'Konsultasi Kebutuhan',
    description:
      'Ceritakan asal, tujuan, jenis barang, dan perkiraan berat muatan melalui WhatsApp.',
    icon: 'message',
    featured: false,
    sortOrder: 1,
    isActive: true,
  },
  {
    id: 2,
    number: '02',
    title: 'Jadwal & Pemuatan',
    description:
      'Kami bantu sesuaikan jadwal, lalu siapkan proses pemuatan yang teratur dan aman.',
    icon: 'calendar',
    featured: false,
    sortOrder: 2,
    isActive: true,
  },
  {
    id: 3,
    number: '03',
    title: 'Pengiriman Terkoordinasi',
    description:
      'Armada bergerak sesuai rute yang disepakati dengan komunikasi yang jelas di setiap tahap.',
    icon: 'truck',
    featured: false,
    sortOrder: 3,
    isActive: true,
  },
  {
    id: 4,
    number: '04',
    title: 'Serah Terima',
    description:
      'Barang tiba di lokasi tujuan dan diserahterimakan sesuai kesepakatan bersama.',
    icon: 'package',
    featured: true,
    sortOrder: 4,
    isActive: true,
  },
]

export const DEFAULT_ADVANTAGES: AdvantageContent[] = [
  {
    id: 1,
    number: '01',
    title: 'Penanganan Terukur',
    description:
      'Prosedur pemuatan, pengangkutan, dan serah terima barang yang teratur di setiap tahap.',
    icon: 'shield',
    sortOrder: 1,
    isActive: true,
  },
  {
    id: 2,
    number: '02',
    title: 'Fokus Area Kalbar',
    description:
      'Mengutamakan layanan distribusi dan pengiriman sesuai rute di Kalimantan Barat.',
    icon: 'route',
    sortOrder: 2,
    isActive: true,
  },
  {
    id: 3,
    number: '03',
    title: 'Jadwal Terkoordinasi',
    description:
      'Penyesuaian jadwal pengiriman berdasarkan kesepakatan dan kebutuhan muatan Anda.',
    icon: 'clock',
    sortOrder: 3,
    isActive: true,
  },
  {
    id: 4,
    number: '04',
    title: 'Komunikasi Langsung',
    description:
      'Konsultasi rute, jenis barang, dan permintaan penawaran langsung via WhatsApp.',
    icon: 'message',
    sortOrder: 4,
    isActive: true,
  },
]

export function createDefaultContent(): SiteContent {
  return {
    settings: { ...DEFAULT_SETTINGS },
    services: DEFAULT_SERVICES.map((item) => ({ ...item })),
    steps: DEFAULT_STEPS.map((item) => ({ ...item })),
    advantages: DEFAULT_ADVANTAGES.map((item) => ({ ...item })),
  }
}

export const INQUIRY_STATUSES = ['baru', 'diproses', 'selesai'] as const
export type InquiryStatus = (typeof INQUIRY_STATUSES)[number]
