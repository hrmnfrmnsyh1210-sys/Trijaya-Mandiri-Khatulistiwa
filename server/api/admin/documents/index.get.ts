import { desc, eq } from 'drizzle-orm'
import { documents } from '../../../db/schema'

export default defineEventHandler(async (event) => {
  const query = getQuery(event)
  const type = query.type
  if (type !== undefined && type !== '' && !isDocumentType(type)) {
    throw createError({ statusCode: 400, message: 'Jenis dokumen tidak valid' })
  }

  const db = useDb()
  const rows = isDocumentType(type)
    ? await db
        .select()
        .from(documents)
        .where(eq(documents.type, type))
        .orderBy(desc(documents.docDate), desc(documents.id))
    : await db.select().from(documents).orderBy(desc(documents.docDate), desc(documents.id))

  const all = await db.select({ id: documents.id, number: documents.number }).from(documents)
  const numberById = new Map(all.map((row) => [row.id, row.number]))

  return rows.map((row) =>
    mapDocumentSummary(row, {
      sourceQuotationNumber: row.sourceQuotationId ? numberById.get(row.sourceQuotationId) ?? null : null,
      convertedInvoiceNumber: row.convertedInvoiceId ? numberById.get(row.convertedInvoiceId) ?? null : null,
    }),
  )
})
