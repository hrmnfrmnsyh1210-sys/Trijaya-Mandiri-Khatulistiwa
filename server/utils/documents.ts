import { and, eq, ne } from 'drizzle-orm'
import { createDefaultContent } from '#shared/content'
import {
  buildDocumentNumber,
  createEmptyDocumentItem,
  parseDocumentSequence,
  type DocumentItem,
  type DocumentRecord,
  type DocumentSummary,
  type DocumentType,
} from '#shared/documents'
import { customers, documents, siteSettings } from '../db/schema'

type Db = ReturnType<typeof useDb>
type DocumentRow = typeof documents.$inferSelect
type CustomerRow = typeof customers.$inferSelect

const round2 = (value: number) => Math.round((Number(value) || 0) * 100) / 100

export function parseDocumentItems(raw: string): DocumentItem[] {
  try {
    const parsed = JSON.parse(raw || '[]')
    if (!Array.isArray(parsed)) return []
    return parsed.map((item) => {
      const base = createEmptyDocumentItem()
      if (!item || typeof item !== 'object') return base
      const record = item as Record<string, unknown>
      return {
        date: typeof record.date === 'string' ? record.date : '',
        containerNo: typeof record.containerNo === 'string' ? record.containerNo : '',
        description: typeof record.description === 'string' ? record.description : '',
        detail: typeof record.detail === 'string' ? record.detail : '',
        qty: Number.isFinite(Number(record.qty)) ? Number(record.qty) : 1,
        unit: typeof record.unit === 'string' ? record.unit : '',
        unitPrice: Number.isFinite(Number(record.unitPrice)) ? Number(record.unitPrice) : 0,
      }
    })
  } catch {
    return []
  }
}

export function serializeDocumentItems(items: DocumentItem[]): string {
  return JSON.stringify(items)
}

export function mapCustomerRow(row: CustomerRow) {
  return {
    id: row.id,
    name: row.name,
    contactName: row.contactName,
    phone: row.phone,
    email: row.email,
    address: row.address,
    notes: row.notes,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  }
}

export function mapDocumentRow(
  row: DocumentRow,
  extras: { sourceQuotationNumber?: string | null; convertedInvoiceNumber?: string | null } = {},
): DocumentRecord {
  return {
    id: row.id,
    type: row.type as DocumentType,
    number: row.number,
    docDate: row.docDate,
    status: row.status as DocumentRecord['status'],
    customerId: row.customerId ?? null,
    customerName: row.customerName,
    customerAttn: row.customerAttn,
    customerAddress: row.customerAddress,
    customerPhone: row.customerPhone,
    customerEmail: row.customerEmail,
    subject: row.subject,
    intro: row.intro,
    closing: row.closing,
    notes: row.notes,
    items: parseDocumentItems(row.items),
    subtotal: Number(row.subtotal) || 0,
    discount: Number(row.discount) || 0,
    taxPercent: Number(row.taxPercent) || 0,
    taxAmount: Number(row.taxAmount) || 0,
    total: Number(row.total) || 0,
    paidAmount: Number(row.paidAmount) || 0,
    sourceQuotationId: row.sourceQuotationId ?? null,
    sourceQuotationNumber: extras.sourceQuotationNumber ?? null,
    convertedInvoiceId: row.convertedInvoiceId ?? null,
    convertedInvoiceNumber: extras.convertedInvoiceNumber ?? null,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  }
}

export function mapDocumentSummary(
  row: DocumentRow,
  extras: { sourceQuotationNumber?: string | null; convertedInvoiceNumber?: string | null } = {},
): DocumentSummary {
  return {
    id: row.id,
    type: row.type as DocumentType,
    number: row.number,
    docDate: row.docDate,
    status: row.status as DocumentSummary['status'],
    customerId: row.customerId ?? null,
    customerName: row.customerName,
    customerAttn: row.customerAttn,
    customerPhone: row.customerPhone,
    subject: row.subject,
    itemCount: parseDocumentItems(row.items).length,
    total: Number(row.total) || 0,
    paidAmount: Number(row.paidAmount) || 0,
    sourceQuotationId: row.sourceQuotationId ?? null,
    sourceQuotationNumber: extras.sourceQuotationNumber ?? null,
    convertedInvoiceId: row.convertedInvoiceId ?? null,
    convertedInvoiceNumber: extras.convertedInvoiceNumber ?? null,
    createdAt: row.createdAt,
  }
}

/**
 * Normalisasi jumlah dibayar sesuai status invoice:
 * - lunas -> total
 * - belum_bayar / batal / penawaran -> 0
 * - sebagian -> nilai yang diisi (dibatasi 0..total)
 */
export function normalizePaidAmount(
  type: DocumentType,
  status: string,
  paidAmount: number | undefined,
  total: number,
): number {
  if (type !== 'invoice') return 0
  if (status === 'lunas') return round2(total)
  if (status === 'belum_bayar' || status === 'batal') return 0
  const value = round2(Number(paidAmount) || 0)
  return Math.min(Math.max(value, 0), round2(total))
}

export function moneyColumn(value: number): string {
  return String(round2(value))
}

/** Ambil nomor dokumen berikutnya untuk tipe tertentu (mis. 001/TJMK/XII/2026). */
export async function generateDocumentNumber(
  db: Db,
  type: DocumentType,
  date: Date = new Date(),
): Promise<string> {
  const [prefixRow] = await db
    .select({ value: siteSettings.value })
    .from(siteSettings)
    .where(eq(siteSettings.key, 'documentPrefix'))
    .limit(1)
  const prefix = prefixRow?.value?.trim() || createDefaultContent().settings.documentPrefix

  const rows = await db
    .select({ number: documents.number })
    .from(documents)
    .where(eq(documents.type, type))

  const year = date.getFullYear()
  let maxSequence = 0
  for (const row of rows) {
    if (!row.number.endsWith(`/${year}`)) continue
    const sequence = parseDocumentSequence(row.number)
    if (sequence > maxSequence) maxSequence = sequence
  }

  return buildDocumentNumber(type, maxSequence + 1, prefix, date)
}

/** Pastikan nomor dokumen belum dipakai dokumen lain dengan tipe yang sama. */
export async function assertUniqueDocumentNumber(
  db: Db,
  type: DocumentType,
  number: string,
  excludeId?: number,
): Promise<void> {
  const conditions = [eq(documents.type, type), eq(documents.number, number)]
  if (excludeId) conditions.push(ne(documents.id, excludeId))
  const [existing] = await db
    .select({ id: documents.id })
    .from(documents)
    .where(and(...conditions))
    .limit(1)
  if (existing) {
    throw createError({
      statusCode: 409,
      message: `Nomor dokumen “${number}” sudah digunakan. Gunakan nomor lain.`,
    })
  }
}

/** Pastikan nama pelanggan belum dipakai (kecuali diri sendiri). */
export async function assertUniqueCustomerName(
  db: Db,
  name: string,
  excludeId?: number,
): Promise<void> {
  const conditions = [eq(customers.name, name)]
  if (excludeId) conditions.push(ne(customers.id, excludeId))
  const [existing] = await db
    .select({ id: customers.id })
    .from(customers)
    .where(and(...conditions))
    .limit(1)
  if (existing) {
    throw createError({
      statusCode: 409,
      message: `Pelanggan “${name}” sudah ada di daftar.`,
    })
  }
}

interface CustomerSnapshot {
  customerId: number | null
  customerName: string
  customerAttn: string
  customerAddress: string
  customerPhone: string
  customerEmail: string
}

/**
 * Tautkan dokumen ke data pelanggan tersimpan. Bila belum tertaut,
 * cari berdasarkan nama atau buat pelanggan baru dari data penerima dokumen.
 */
export async function resolveCustomerId(db: Db, data: CustomerSnapshot): Promise<number | null> {
  if (data.customerId) {
    const [existing] = await db
      .select({ id: customers.id })
      .from(customers)
      .where(eq(customers.id, data.customerId))
      .limit(1)
    if (existing) return existing.id
  }

  const name = data.customerName.trim()
  if (!name) return null

  const [byName] = await db
    .select({ id: customers.id })
    .from(customers)
    .where(eq(customers.name, name))
    .limit(1)
  if (byName) return byName.id

  const attn = data.customerAttn.trim()
  const [inserted] = await db
    .insert(customers)
    .values({
      name,
      contactName: /^pimpinan$/i.test(attn) ? '' : attn,
      phone: data.customerPhone.trim(),
      email: data.customerEmail.trim(),
      address: data.customerAddress.trim(),
      notes: '',
    })
    .$returningId()

  return inserted?.id ?? null
}

/** Ambil dokumen beserta nomor dokumen terkait (penawaran asal / invoice hasil konversi). */
export async function findDocumentWithRelations(db: Db, id: number): Promise<DocumentRecord | null> {
  const [row] = await db.select().from(documents).where(eq(documents.id, id)).limit(1)
  if (!row) return null

  const extras: { sourceQuotationNumber?: string | null; convertedInvoiceNumber?: string | null } = {}

  if (row.sourceQuotationId) {
    const [source] = await db
      .select({ number: documents.number })
      .from(documents)
      .where(eq(documents.id, row.sourceQuotationId))
      .limit(1)
    extras.sourceQuotationNumber = source?.number ?? null
  }
  if (row.convertedInvoiceId) {
    const [target] = await db
      .select({ number: documents.number })
      .from(documents)
      .where(eq(documents.id, row.convertedInvoiceId))
      .limit(1)
    extras.convertedInvoiceNumber = target?.number ?? null
  }

  return mapDocumentRow(row, extras)
}
