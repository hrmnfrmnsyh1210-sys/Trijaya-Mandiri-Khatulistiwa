import { z } from 'zod'
import {
  ADVANTAGE_ICON_NAMES,
  INQUIRY_STATUSES,
  SERVICE_ICON_NAMES,
  STEP_ICON_NAMES,
} from '#shared/content'
import {
  ALL_DOCUMENT_STATUSES,
  DOCUMENT_TYPES,
  type DocumentType,
} from '#shared/documents'
import { EXPENSE_CATEGORIES, normalizePlateNumber } from '#shared/expenses'
import { CONTAINER_SIZES, LOAD_PAYMENT_STATUSES } from '#shared/loads'
import { PROOF_JOB_STATUSES } from '#shared/proofs'

export const loginSchema = z.object({
  email: z
    .string({ required_error: 'Email wajib diisi' })
    .trim()
    .min(1, 'Email wajib diisi')
    .email('Format email tidak valid')
    .max(190),
  password: z
    .string({ required_error: 'Kata sandi wajib diisi' })
    .min(1, 'Kata sandi wajib diisi')
    .max(200),
})

export const settingsSchema = z.object({
  companyName: z
    .string()
    .trim()
    .min(2, 'Nama perusahaan minimal 2 karakter')
    .max(160, 'Nama perusahaan maksimal 160 karakter'),
  tagline: z.string().trim().max(400, 'Tagline maksimal 400 karakter'),
  whatsappNumber: z
    .string()
    .trim()
    .min(8, 'Nomor WhatsApp minimal 8 digit')
    .max(30, 'Nomor WhatsApp terlalu panjang')
    .regex(/^[0-9+\-\s()]+$/, 'Nomor WhatsApp hanya boleh berisi angka dan simbol + - ( )'),
  email: z
    .string()
    .trim()
    .max(190, 'Email maksimal 190 karakter')
    .refine(
      (value) => value === '' || value.includes('[') || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value),
      'Format email tidak valid',
    ),
  address: z.string().trim().max(400, 'Alamat maksimal 400 karakter'),
  workingHours: z.string().trim().max(200, 'Jam kerja maksimal 200 karakter'),
  heroShipUrl: z
    .string()
    .trim()
    .max(300, 'URL gambar maksimal 300 karakter')
    .refine(
      (value) => value === '' || value.startsWith('/') || /^https?:\/\//.test(value),
      'URL gambar harus diawali "/" atau "http(s)://"',
    ),
  // Kop surat & dokumen
  npwp: z
    .string()
    .trim()
    .max(40, 'NPWP maksimal 40 karakter')
    .regex(/^[0-9.\-\s]*$/, 'NPWP hanya boleh berisi angka, titik, dan tanda hubung'),
  letterheadAddress: z.string().trim().max(400, 'Alamat kop maksimal 400 karakter'),
  letterheadPhone: z
    .string()
    .trim()
    .max(40, 'Nomor telepon kop maksimal 40 karakter')
    .regex(/^[0-9+\-\s()]*$/, 'Nomor telepon hanya boleh berisi angka dan simbol + - ( )'),
  letterheadEmail: z
    .string()
    .trim()
    .max(190, 'Email maksimal 190 karakter')
    .refine(
      (value) => value === '' || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value),
      'Format email kop tidak valid',
    ),
  city: z.string().trim().max(80, 'Nama kota maksimal 80 karakter'),
  signerName: z.string().trim().max(120, 'Nama penanda tangan maksimal 120 karakter'),
  signerTitle: z.string().trim().max(120, 'Jabatan penanda tangan maksimal 120 karakter'),
  bankName: z.string().trim().max(80, 'Nama bank maksimal 80 karakter'),
  bankAccountNumber: z
    .string()
    .trim()
    .max(60, 'Nomor rekening maksimal 60 karakter')
    .regex(/^[0-9.\-\s]*$/, 'Nomor rekening hanya boleh berisi angka, titik, dan tanda hubung'),
  bankAccountName: z.string().trim().max(120, 'Nama pemilik rekening maksimal 120 karakter'),
  documentPrefix: z
    .string()
    .trim()
    .max(12, 'Kode dokumen maksimal 12 karakter')
    .regex(/^[A-Za-z0-9-]*$/, 'Kode dokumen hanya boleh berisi huruf, angka, dan tanda hubung'),
  hiddenAdminMenus: z.string().trim().max(2000).optional().default('[]'),
})

const sortOrderSchema = z.coerce
  .number({ invalid_type_error: 'Urutan tampil harus berupa angka' })
  .int('Urutan tampil harus bilangan bulat')
  .min(0, 'Urutan tampil minimal 0')
  .max(9999, 'Urutan tampil maksimal 9999')

const numberSchema = z
  .string()
  .trim()
  .min(1, 'Nomor urut tampilan wajib diisi')
  .max(8, 'Nomor urut tampilan maksimal 8 karakter')

export const serviceSchema = z.object({
  number: numberSchema,
  title: z.string().trim().min(2, 'Nama layanan minimal 2 karakter').max(160),
  tag: z.string().trim().max(160, 'Label maksimal 160 karakter'),
  description: z.string().trim().min(2, 'Deskripsi minimal 2 karakter').max(1000),
  icon: z.enum(SERVICE_ICON_NAMES, { errorMap: () => ({ message: 'Ikon layanan tidak valid' }) }),
  featured: z.boolean(),
  sortOrder: sortOrderSchema,
  isActive: z.boolean(),
})

export const stepSchema = z.object({
  number: numberSchema,
  title: z.string().trim().min(2, 'Judul langkah minimal 2 karakter').max(160),
  description: z.string().trim().min(2, 'Deskripsi minimal 2 karakter').max(1000),
  icon: z.enum(STEP_ICON_NAMES, { errorMap: () => ({ message: 'Ikon langkah tidak valid' }) }),
  featured: z.boolean(),
  sortOrder: sortOrderSchema,
  isActive: z.boolean(),
})

export const advantageSchema = z.object({
  number: numberSchema,
  title: z.string().trim().min(2, 'Judul keunggulan minimal 2 karakter').max(160),
  description: z.string().trim().min(2, 'Deskripsi minimal 2 karakter').max(1000),
  icon: z.enum(ADVANTAGE_ICON_NAMES, { errorMap: () => ({ message: 'Ikon keunggulan tidak valid' }) }),
  sortOrder: sortOrderSchema,
  isActive: z.boolean(),
})

export const inquirySchema = z.object({
  name: z.string().trim().min(2, 'Nama minimal 2 karakter').max(120, 'Nama maksimal 120 karakter'),
  phone: z
    .string()
    .trim()
    .min(8, 'Nomor WhatsApp minimal 8 digit')
    .max(30, 'Nomor WhatsApp terlalu panjang')
    .regex(/^[0-9+\-\s()]+$/, 'Nomor WhatsApp hanya boleh berisi angka dan simbol + - ( )')
    .refine((value) => {
      const digits = value.replace(/\D/g, '')
      return digits.length >= 9 && digits.length <= 15
    }, 'Nomor WhatsApp tidak valid'),
  origin: z.string().trim().max(160).optional().default(''),
  destination: z.string().trim().max(160).optional().default(''),
  service: z.string().trim().max(160).optional().default(''),
  message: z.string().trim().max(1000, 'Catatan maksimal 1000 karakter').optional().default(''),
  // Honeypot anti-bot: harus kosong.
  website: z.string().max(200).optional().default(''),
})

export const inquiryStatusSchema = z.object({
  status: z.enum(INQUIRY_STATUSES, {
    errorMap: () => ({ message: 'Status tidak valid' }),
  }),
})

/* ------------------------------------------------------------------ */
/* Pelanggan                                                           */
/* ------------------------------------------------------------------ */

const phoneRule = z
  .string()
  .trim()
  .max(40, 'Nomor telepon maksimal 40 karakter')
  .regex(/^[0-9+\-\s()]*$/, 'Nomor telepon hanya boleh berisi angka dan simbol + - ( )')

const optionalEmailRule = z
  .string()
  .trim()
  .max(190, 'Email maksimal 190 karakter')
  .refine(
    (value) => value === '' || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value),
    'Format email tidak valid',
  )

export const customerSchema = z.object({
  name: z
    .string({ required_error: 'Nama pelanggan wajib diisi' })
    .trim()
    .min(2, 'Nama pelanggan minimal 2 karakter')
    .max(190, 'Nama pelanggan maksimal 190 karakter'),
  contactName: z.string().trim().max(120, 'Nama kontak maksimal 120 karakter').optional().default(''),
  phone: phoneRule.optional().default(''),
  email: optionalEmailRule.optional().default(''),
  address: z.string().trim().max(500, 'Alamat maksimal 500 karakter').optional().default(''),
  notes: z.string().trim().max(1000, 'Catatan maksimal 1000 karakter').optional().default(''),
})

/* ------------------------------------------------------------------ */
/* Dokumen (penawaran & invoice)                                       */
/* ------------------------------------------------------------------ */

const isoDateRule = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Format tanggal harus YYYY-MM-DD')

const moneyRule = z.coerce
  .number({ invalid_type_error: 'Nilai harus berupa angka' })
  .finite('Nilai harus berupa angka')
  .min(0, 'Nilai tidak boleh negatif')
  .max(999_999_999_999, 'Nilai terlalu besar')

export const documentItemSchema = z.object({
  date: z
    .string()
    .trim()
    .max(10)
    .refine((value) => value === '' || /^\d{4}-\d{2}-\d{2}$/.test(value), 'Tanggal item tidak valid')
    .optional()
    .default(''),
  containerNo: z.string().trim().max(60, 'Nomor kontainer maksimal 60 karakter').optional().default(''),
  description: z.string().trim().max(300, 'Uraian maksimal 300 karakter').optional().default(''),
  detail: z.string().trim().max(400, 'Keterangan maksimal 400 karakter').optional().default(''),
  qty: z.coerce
    .number({ invalid_type_error: 'Qty harus berupa angka' })
    .finite('Qty harus berupa angka')
    .min(0, 'Qty tidak boleh negatif')
    .max(999_999, 'Qty terlalu besar')
    .optional()
    .default(1),
  unit: z.string().trim().max(20, 'Satuan maksimal 20 karakter').optional().default(''),
  unitPrice: moneyRule.optional().default(0),
})

export const documentSchema = z
  .object({
    type: z.enum(DOCUMENT_TYPES, { errorMap: () => ({ message: 'Jenis dokumen tidak valid' }) }),
    number: z
      .string({ required_error: 'Nomor dokumen wajib diisi' })
      .trim()
      .min(1, 'Nomor dokumen wajib diisi')
      .max(60, 'Nomor dokumen maksimal 60 karakter'),
    docDate: isoDateRule,
    status: z.enum(ALL_DOCUMENT_STATUSES, { errorMap: () => ({ message: 'Status tidak valid' }) }),
    customerId: z.number().int().positive().nullable().optional().default(null),
    customerName: z
      .string({ required_error: 'Nama pelanggan wajib diisi' })
      .trim()
      .min(2, 'Nama pelanggan minimal 2 karakter')
      .max(190, 'Nama pelanggan maksimal 190 karakter'),
    customerAttn: z.string().trim().max(190, 'Keterangan penerima maksimal 190 karakter').optional().default(''),
    customerAddress: z.string().trim().max(500, 'Alamat penerima maksimal 500 karakter').optional().default(''),
    customerPhone: phoneRule.optional().default(''),
    customerEmail: optionalEmailRule.optional().default(''),
    subject: z.string().trim().max(190, 'Hal maksimal 190 karakter').optional().default(''),
    intro: z.string().trim().max(2000, 'Paragraf pembuka maksimal 2000 karakter').optional().default(''),
    closing: z.string().trim().max(2000, 'Paragraf penutup maksimal 2000 karakter').optional().default(''),
    notes: z.string().trim().max(2000, 'Catatan maksimal 2000 karakter').optional().default(''),
    items: z
      .array(documentItemSchema)
      .min(1, 'Tambahkan minimal satu item')
      .max(200, 'Maksimal 200 item per dokumen'),
    discount: moneyRule.optional().default(0),
    taxPercent: z.coerce
      .number({ invalid_type_error: 'PPN harus berupa angka' })
      .finite('PPN harus berupa angka')
      .min(0, 'PPN tidak boleh negatif')
      .max(100, 'PPN maksimal 100%')
      .optional()
      .default(0),
    paidAmount: moneyRule.optional().default(0),
  })
  .superRefine((data, ctx) => {
    const validStatuses: readonly string[] = data.type === 'invoice'
      ? ['belum_bayar', 'sebagian', 'lunas', 'batal']
      : ['draft', 'terkirim', 'disetujui', 'ditolak']
    if (!validStatuses.includes(data.status)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['status'],
        message: 'Status tidak sesuai dengan jenis dokumen',
      })
    }

    const subtotal = data.items.reduce((sum, item) => sum + item.qty * item.unitPrice, 0)
    if (data.discount > subtotal) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['discount'],
        message: 'Diskon tidak boleh melebihi subtotal',
      })
    }

    if (data.type === 'penawaran') {
      const hasContent = data.items.some((item) => item.description.trim() || item.detail.trim())
      if (!hasContent) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['items'],
          message: 'Isi uraian atau keterangan pada minimal satu item',
        })
      }
    } else {
      const hasContent = data.items.some(
        (item) => item.description.trim() || item.detail.trim() || item.containerNo.trim(),
      )
      if (!hasContent) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['items'],
          message: 'Isi tujuan atau nomor kontainer pada minimal satu item',
        })
      }
      if (data.status === 'sebagian') {
        const gross = subtotal - data.discount
        const tax = Math.round(((gross * data.taxPercent) / 100) * 100) / 100
        const total = Math.round((gross + tax) * 100) / 100
        if (data.paidAmount <= 0) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['paidAmount'],
            message: 'Isi jumlah dibayar untuk status Dibayar Sebagian',
          })
        } else if (data.paidAmount >= total) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['paidAmount'],
            message: 'Jumlah dibayar harus lebih kecil dari total. Gunakan status Lunas bila sudah lunas',
          })
        }
      }
    }
  })

export const documentStatusSchema = z.object({
  status: z.enum(ALL_DOCUMENT_STATUSES, { errorMap: () => ({ message: 'Status tidak valid' }) }),
  paidAmount: moneyRule.optional(),
})

export type DocumentInput = z.infer<typeof documentSchema>

export function isDocumentType(value: unknown): value is DocumentType {
  return typeof value === 'string' && (DOCUMENT_TYPES as readonly string[]).includes(value)
}

/* ------------------------------------------------------------------ */
/* Kendaraan & Pengeluaran Kendaraan                                   */
/* ------------------------------------------------------------------ */

export const vehicleSchema = z.object({
  plateNumber: z
    .string({ required_error: 'Nomor polisi wajib diisi' })
    .transform((value) => normalizePlateNumber(value))
    .refine((value) => value.length >= 3, 'Nomor polisi minimal 3 karakter')
    .refine((value) => value.length <= 24, 'Nomor polisi maksimal 24 karakter')
    .refine((value) => /^[A-Z0-9\-\s]+$/.test(value), 'Nomor polisi hanya boleh berisi huruf, angka, spasi, atau tanda hubung'),
  name: z
    .string({ required_error: 'Nama kendaraan wajib diisi' })
    .trim()
    .min(2, 'Nama kendaraan minimal 2 karakter')
    .max(120, 'Nama kendaraan maksimal 120 karakter'),
  type: z.string().trim().max(60, 'Jenis kendaraan maksimal 60 karakter').optional().default(''),
  driverName: z.string().trim().max(120, 'Nama sopir maksimal 120 karakter').optional().default(''),
  notes: z.string().trim().max(1000, 'Catatan maksimal 1000 karakter').optional().default(''),
  isActive: z.boolean().optional().default(true),
})

export const vehicleExpenseSchema = z.object({
  vehicleId: z
    .union([z.number(), z.string(), z.null(), z.undefined()])
    .transform((value) => {
      if (value === null || value === undefined || value === '') return null
      const num = Number(value)
      return Number.isInteger(num) && num > 0 ? num : null
    }),
  expenseDate: isoDateRule,
  category: z.enum(EXPENSE_CATEGORIES, {
    errorMap: () => ({ message: 'Kategori pengeluaran tidak valid' }),
  }),
  amount: z.coerce
    .number({ invalid_type_error: 'Nominal harus berupa angka' })
    .finite('Nominal harus berupa angka')
    .positive('Nominal pengeluaran harus lebih dari 0')
    .max(999_999_999_999, 'Nominal terlalu besar'),
  driverName: z.string().trim().max(120, 'Nama sopir maksimal 120 karakter').optional().default(''),
  vendor: z.string().trim().max(160, 'Nama vendor / bengkel maksimal 160 karakter').optional().default(''),
  description: z.string().trim().max(300, 'Uraian maksimal 300 karakter').optional().default(''),
  notes: z.string().trim().max(1000, 'Catatan maksimal 1000 karakter').optional().default(''),
})

/* ------------------------------------------------------------------ */
/* Bukti Foto Kontainer (POD)                                          */
/* ------------------------------------------------------------------ */

export const proofJobSchema = z.object({
  containerNo: z
    .string({ required_error: 'Nomor kontainer wajib diisi' })
    .trim()
    .toUpperCase()
    .min(3, 'Nomor kontainer minimal 3 karakter')
    .max(60, 'Nomor kontainer maksimal 60 karakter'),
  vehicleId: z
    .union([z.number(), z.string(), z.null(), z.undefined()])
    .transform((value) => {
      if (value === null || value === undefined || value === '') return null
      const num = Number(value)
      return Number.isInteger(num) && num > 0 ? num : null
    }),
  driverName: z.string().trim().max(120, 'Nama sopir maksimal 120 karakter').optional().default(''),
  driverPhone: phoneRule.optional().default(''),
  customerName: z.string().trim().max(190, 'Nama pelanggan maksimal 190 karakter').optional().default(''),
  origin: z.string().trim().max(160, 'Lokasi asal maksimal 160 karakter').optional().default(''),
  destination: z.string().trim().max(160, 'Lokasi tujuan maksimal 160 karakter').optional().default(''),
  notes: z.string().trim().max(1000, 'Catatan maksimal 1000 karakter').optional().default(''),
})

export const proofJobStatusSchema = z.object({
  status: z.enum(PROOF_JOB_STATUSES, {
    errorMap: () => ({ message: 'Status tugas tidak valid' }),
  }),
})

/* ------------------------------------------------------------------ */
/* Pencatatan Muatan & Slip Gaji Supir                                 */
/* ------------------------------------------------------------------ */

const nullableVehicleIdSchema = z
  .union([z.number(), z.string(), z.null(), z.undefined()])
  .transform((value) => {
    if (value === null || value === undefined || value === '') return null
    const num = Number(value)
    return Number.isInteger(num) && num > 0 ? num : null
  })

export const driverLoadSchema = z.object({
  loadDate: isoDateRule,
  driverName: z
    .string({ required_error: 'Nama supir wajib diisi' })
    .trim()
    .min(1, 'Nama supir wajib diisi')
    .max(120, 'Nama supir maksimal 120 karakter'),
  containerSize: z.enum(CONTAINER_SIZES, {
    errorMap: () => ({ message: 'Pilih ukuran kontainer (20", 40", atau 45")' }),
  }),
  destination: z
    .string({ required_error: 'Tujuan wajib diisi' })
    .trim()
    .min(1, 'Tujuan wajib diisi')
    .max(190, 'Tujuan maksimal 190 karakter'),
  containerNo: z.string().trim().max(60, 'Nomor kontainer maksimal 60 karakter').optional().default(''),
  ownerName: z.string().trim().max(190, 'Nama pemilik maksimal 190 karakter').optional().default(''),
  vehicleId: nullableVehicleIdSchema,
  driverFee: moneyRule.optional().default(0),
  paymentStatus: z.enum(LOAD_PAYMENT_STATUSES).optional().default('belum_dibayar'),
  notes: z.string().trim().max(1000, 'Catatan maksimal 1000 karakter').optional().default(''),
})

export const driverLoadBatchSchema = z.object({
  items: z
    .array(driverLoadSchema)
    .min(1, 'Tambahkan minimal satu baris muatan')
    .max(100, 'Maksimal 100 muatan per penyimpanan'),
})

export const driverLoanSchema = z.object({
  loanDate: isoDateRule,
  driverName: z
    .string({ required_error: 'Nama supir wajib diisi' })
    .trim()
    .min(1, 'Nama supir wajib diisi')
    .max(120, 'Nama supir maksimal 120 karakter'),
  amount: moneyRule.positive('Jumlah pinjaman harus lebih dari 0'),
  notes: z.string().trim().max(1000, 'Catatan maksimal 1000 karakter').optional().default(''),
})

export const driverLoadMarkPaidSchema = z.object({
  ids: z.array(z.coerce.number().int().positive()).min(1, 'Pilih minimal satu muatan'),
  paymentStatus: z.enum(LOAD_PAYMENT_STATUSES).optional().default('dibayar'),
})
