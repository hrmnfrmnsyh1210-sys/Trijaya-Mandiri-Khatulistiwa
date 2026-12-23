import { eq } from 'drizzle-orm'
import { services } from '../../../db/schema'

export default defineEventHandler(async (event) => {
  const id = parseIdParam(event)
  const db = useDb()

  const [existing] = await db
    .select({ id: services.id })
    .from(services)
    .where(eq(services.id, id))
    .limit(1)

  if (!existing) {
    throw createError({ statusCode: 404, message: 'Layanan tidak ditemukan.' })
  }

  await db.delete(services).where(eq(services.id, id))
  return { ok: true }
})
