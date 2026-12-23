import { computeDocumentTotals } from '#shared/documents'
import { documents } from '../../../db/schema'

export default defineEventHandler(async (event) => {
  const data = await parseRequestBody(event, documentSchema)
  const db = useDb()

  await assertUniqueDocumentNumber(db, data.type, data.number)

  const totals = computeDocumentTotals(data.items, data.discount, data.taxPercent)
  const paidAmount = normalizePaidAmount(data.type, data.status, data.paidAmount, totals.total)
  const customerId = await resolveCustomerId(db, data)
  const isQuotation = data.type === 'penawaran'

  const [inserted] = await db
    .insert(documents)
    .values({
      type: data.type,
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
      sourceQuotationId: null,
      convertedInvoiceId: null,
    })
    .$returningId()

  if (!inserted?.id) {
    throw createError({ statusCode: 500, message: 'Gagal menyimpan dokumen.' })
  }

  const saved = await findDocumentWithRelations(db, inserted.id)
  setResponseStatus(event, 201)
  return saved!
})
