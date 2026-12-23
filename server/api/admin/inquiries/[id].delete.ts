import { eq } from 'drizzle-orm'
import { inquiries } from '../../../db/schema'

export default defineEventHandler(async (event) => {
  const id = parseIdParam(event)
  const db = useDb()

  const [existing] = await db
    .select({ id: inquiries.id })
    .from(inquiries)
    .where(eq(inquiries.id, id))
    .limit(1)

  if (!existing) {
    throw createError({ statusCode: 404, message: 'Pesan tidak ditemukan.' })
  }

  await db.delete(inquiries).where(eq(inquiries.id, id))
  return { ok: true }
})
