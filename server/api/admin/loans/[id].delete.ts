import { eq } from 'drizzle-orm'
import { driverLoans } from '../../../db/schema'

export default defineEventHandler(async (event) => {
  const id = parseIdParam(event)
  const db = useDb()

  const [existing] = await db
    .select({ id: driverLoans.id })
    .from(driverLoans)
    .where(eq(driverLoans.id, id))
    .limit(1)
  if (!existing) {
    throw createError({ statusCode: 404, message: 'Pinjaman supir tidak ditemukan.' })
  }

  await db.delete(driverLoans).where(eq(driverLoans.id, id))
  return { ok: true, id }
})
