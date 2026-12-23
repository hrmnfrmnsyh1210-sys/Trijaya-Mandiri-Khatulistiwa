import { eq } from 'drizzle-orm'
import { inquiries } from '../../../db/schema'

export default defineEventHandler(async (event) => {
  const id = parseIdParam(event)
  const data = await parseRequestBody(event, inquiryStatusSchema)
  const db = useDb()

  const [existing] = await db
    .select({ id: inquiries.id })
    .from(inquiries)
    .where(eq(inquiries.id, id))
    .limit(1)

  if (!existing) {
    throw createError({ statusCode: 404, message: 'Pesan tidak ditemukan.' })
  }

  await db.update(inquiries).set({ status: data.status }).where(eq(inquiries.id, id))

  const [row] = await db.select().from(inquiries).where(eq(inquiries.id, id)).limit(1)
  return row!
})
