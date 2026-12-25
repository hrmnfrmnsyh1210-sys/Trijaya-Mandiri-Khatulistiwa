import { eq } from 'drizzle-orm'
import { vehicleExpenses } from '../../../db/schema'

export default defineEventHandler(async (event) => {
  const id = parseIdParam(event)
  const db = useDb()

  const [existing] = await db
    .select({ id: vehicleExpenses.id })
    .from(vehicleExpenses)
    .where(eq(vehicleExpenses.id, id))
    .limit(1)
  if (!existing) {
    throw createError({ statusCode: 404, message: 'Catatan pengeluaran tidak ditemukan.' })
  }

  await db.delete(vehicleExpenses).where(eq(vehicleExpenses.id, id))
  return { ok: true, id }
})
