import { eq } from 'drizzle-orm'
import { computeDocumentTotals, todayIso } from '#shared/documents'
import { documents } from '../../../../db/schema'

/**
 * Konversi surat penawaran yang disetujui menjadi invoice baru dengan
 * menyalin data pelanggan, item, diskon, dan PPN. Nomor invoice dibuat otomatis.
 */
export default defineEventHandler(async (event) => {
  const id = parseIdParam(event)
  const db = useDb()

  const [source] = await db.select().from(documents).where(eq(documents.id, id)).limit(1)
  if (!source) {
    throw createError({ statusCode: 404, message: 'Penawaran tidak ditemukan.' })
  }
  if (source.type !== 'penawaran') {
    throw createError({ statusCode: 400, message: 'Hanya surat penawaran yang dapat dikonversi menjadi invoice.' })
  }

  if (source.convertedInvoiceId) {
    const [existingInvoice] = await db
      .select({ id: documents.id })
      .from(documents)
      .where(eq(documents.id, source.convertedInvoiceId))
      .limit(1)
    if (existingInvoice) {
      throw createError({
        statusCode: 409,
        message: 'Penawaran ini sudah dikonversi menjadi invoice.',
        data: { invoiceId: existingInvoice.id },
      })
    }
  }

  const today = new Date()
  const number = await generateDocumentNumber(db, 'invoice', today)
  const docDate = todayIso(today)
  const items = parseDocumentItems(source.items)
  const totals = computeDocumentTotals(items, Number(source.discount) || 0, Number(source.taxPercent) || 0)

  const [inserted] = await db
    .insert(documents)
    .values({
      type: 'invoice',
      number,
      docDate,
      status: 'belum_bayar',
      customerId: source.customerId ?? null,
      customerName: source.customerName,
      customerAttn: source.customerAttn,
      customerAddress: source.customerAddress,
      customerPhone: source.customerPhone,
      customerEmail: source.customerEmail,
      subject: '',
      intro: '',
      closing: '',
      notes: source.notes,
      items: serializeDocumentItems(items),
      subtotal: moneyColumn(totals.subtotal),
      discount: moneyColumn(totals.discount),
      taxPercent: moneyColumn(totals.taxPercent),
      taxAmount: moneyColumn(totals.taxAmount),
      total: moneyColumn(totals.total),
      paidAmount: '0',
      sourceQuotationId: source.id,
      convertedInvoiceId: null,
    })
    .$returningId()

  if (!inserted?.id) {
    throw createError({ statusCode: 500, message: 'Gagal membuat invoice dari penawaran.' })
  }

  await db
    .update(documents)
    .set({ convertedInvoiceId: inserted.id, status: 'disetujui' })
    .where(eq(documents.id, source.id))

  const invoice = await findDocumentWithRelations(db, inserted.id)
  setResponseStatus(event, 201)
  return invoice!
})
