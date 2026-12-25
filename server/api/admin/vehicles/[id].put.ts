import { eq } from 'drizzle-orm'
import { vehicleExpenses, vehicles } from '../../../db/schema'

export default defineEventHandler(async (event) => {
  const id = parseIdParam(event)
  const data = await parseRequestBody(event, vehicleSchema)
  const db = useDb()

  const [existing] = await db.select({ id: vehicles.id }).from(vehicles).where(eq(vehicles.id, id)).limit(1)
  if (!existing) {
    throw createError({ statusCode: 404, message: 'Kendaraan tidak ditemukan.' })
  }

  await assertUniquePlateNumber(db, data.plateNumber, id)

  await db
    .update(vehicles)
    .set({
      plateNumber: data.plateNumber,
      name: data.name,
      type: data.type,
      driverName: data.driverName,
      notes: data.notes,
      isActive: data.isActive,
    })
    .where(eq(vehicles.id, id))

  const [[updated], expenseRows] = await Promise.all([
    db.select().from(vehicles).where(eq(vehicles.id, id)).limit(1),
    db
      .select({ amount: vehicleExpenses.amount })
      .from(vehicleExpenses)
      .where(eq(vehicleExpenses.vehicleId, id)),
  ])

  const totalExpense = expenseRows.reduce((sum, row) => sum + (Number(row.amount) || 0), 0)
  return mapVehicleRow(updated!, { expenseCount: expenseRows.length, totalExpense })
})
