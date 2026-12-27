import { eq } from 'drizzle-orm'
import { driverLoads } from '../../../db/schema'

export default defineEventHandler(async (event) => {
  const id = parseIdParam(event)
  const db = useDb()

  const [existing] = await db
    .select({ id: driverLoads.id })
    .from(driverLoads)
    .where(eq(driverLoads.id, id))
    .limit(1)
  if (!existing) {
    throw createError({ statusCode: 404, message: 'Catatan muatan tidak ditemukan.' })
  }

  await db.delete(driverLoads).where(eq(driverLoads.id, id))
  return { ok: true, id }
})
