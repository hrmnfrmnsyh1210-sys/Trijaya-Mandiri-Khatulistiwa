import { eq } from 'drizzle-orm'
import { computeDocumentTotals } from '#shared/documents'
import { documents } from '../../../../db/schema'

export default defineEventHandler(async (event) => {
  const id = parseIdParam(event)
  const data = await parseRequestBody(event, documentSchema)
  const db = useDb()

  const [existing] = await db.select().from(documents).where(eq(documents.id, id)).limit(1)
  if (!existing) {
    throw createError({ statusCode: 404, message: 'Dokumen tidak ditemukan.' })
  }
  if (existing.type !== data.type) {
    throw createError({ statusCode: 400, message: 'Jenis dokumen tidak dapat diubah.' })
  }

  await assertUniqueDocumentNumber(db, data.type, data.number, id)

  const totals = computeDocumentTotals(data.items, data.discount, data.taxPercent)
  const paidAmount = normalizePaidAmount(data.type, data.status, data.paidAmount, totals.total)
  const customerId = await resolveCustomerId(db, data)
  const isQuotation = data.type === 'penawaran'

  await db
    .update(documents)
    .set({
      number: data.number,
      docDate: data.docDate,
      status: data.status,
      customerId,
      customerName: data.customerName,
      customerAttn: data.customerAttn,
      customerAddress: data.customerAddress,
      customerPhone: data.customerPhone,
      customerEmail: data.customerEmail,
      subject: isQuotation ? data.subject : '',
      intro: isQuotation ? data.intro : '',
      closing: isQuotation ? data.closing : '',
      notes: data.notes,
      items: serializeDocumentItems(data.items),
      subtotal: moneyColumn(totals.subtotal),
      discount: moneyColumn(totals.discount),
      taxPercent: moneyColumn(totals.taxPercent),
      taxAmount: moneyColumn(totals.taxAmount),
      total: moneyColumn(totals.total),
      paidAmount: moneyColumn(paidAmount),
    })
    .where(eq(documents.id, id))

  return (await findDocumentWithRelations(db, id))!
})
