import { eq } from 'drizzle-orm'
import { customers, documents } from '../../../db/schema'

export default defineEventHandler(async (event) => {
  const id = parseIdParam(event)
  const db = useDb()

  const [existing] = await db
    .select({ id: customers.id })
    .from(customers)
    .where(eq(customers.id, id))
    .limit(1)
  if (!existing) {
    throw createError({ statusCode: 404, message: 'Pelanggan tidak ditemukan.' })
  }

  // Dokumen tetap menyimpan salinan data penerima; cukup lepas tautannya.
  await db.update(documents).set({ customerId: null }).where(eq(documents.customerId, id))
  await db.delete(customers).where(eq(customers.id, id))

  return { ok: true }
})
