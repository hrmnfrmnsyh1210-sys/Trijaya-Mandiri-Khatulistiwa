import { eq } from 'drizzle-orm'
import { documents } from '../../../../db/schema'

export default defineEventHandler(async (event) => {
  const id = parseIdParam(event)
  const db = useDb()

  const [existing] = await db.select().from(documents).where(eq(documents.id, id)).limit(1)
  if (!existing) {
    throw createError({ statusCode: 404, message: 'Dokumen tidak ditemukan.' })
  }

  // Lepas tautan konversi agar dokumen pasangan tidak menunjuk ke dokumen yang sudah dihapus.
  if (existing.sourceQuotationId) {
    await db
      .update(documents)
      .set({ convertedInvoiceId: null })
      .where(eq(documents.id, existing.sourceQuotationId))
  }
  if (existing.convertedInvoiceId) {
    await db
      .update(documents)
      .set({ sourceQuotationId: null })
      .where(eq(documents.id, existing.convertedInvoiceId))
  }

  await db.delete(documents).where(eq(documents.id, id))
  return { ok: true }
})
