import { count, eq } from 'drizzle-orm'
import { vehicleExpenses, vehicles } from '../../../db/schema'

export default defineEventHandler(async (event) => {
  const id = parseIdParam(event)
  const db = useDb()

  const [existing] = await db.select().from(vehicles).where(eq(vehicles.id, id)).limit(1)
  if (!existing) {
    throw createError({ statusCode: 404, message: 'Kendaraan tidak ditemukan.' })
  }

  const [usage] = await db
    .select({ total: count() })
    .from(vehicleExpenses)
    .where(eq(vehicleExpenses.vehicleId, id))

  if (Number(usage?.total || 0) > 0) {
    throw createError({
      statusCode: 409,
      message: `Kendaraan ${existing.plateNumber} memiliki ${usage!.total} catatan pengeluaran. Hapus catatan terkait terlebih dahulu atau nonaktifkan kendaraan.`,
    })
  }

  await db.delete(vehicles).where(eq(vehicles.id, id))
  return { ok: true, id }
})
