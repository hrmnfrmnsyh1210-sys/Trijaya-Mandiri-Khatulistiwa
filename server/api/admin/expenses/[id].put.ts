import { eq } from 'drizzle-orm'
import { vehicleExpenses, vehicles } from '../../../db/schema'

export default defineEventHandler(async (event) => {
  const id = parseIdParam(event)
  const data = await parseRequestBody(event, vehicleExpenseSchema)
  const db = useDb()

  const [existing] = await db
    .select({ id: vehicleExpenses.id })
    .from(vehicleExpenses)
    .where(eq(vehicleExpenses.id, id))
    .limit(1)
  if (!existing) {
    throw createError({ statusCode: 404, message: 'Catatan pengeluaran tidak ditemukan.' })
  }

  let vehicle: { id: number; plateNumber: string; name: string } | null = null
  if (data.vehicleId) {
    const [found] = await db
      .select({ id: vehicles.id, plateNumber: vehicles.plateNumber, name: vehicles.name })
      .from(vehicles)
      .where(eq(vehicles.id, data.vehicleId))
      .limit(1)
    if (!found) {
      throw createError({ statusCode: 400, message: 'Kendaraan yang dipilih tidak ditemukan.' })
    }
    vehicle = found
  }

  await db
    .update(vehicleExpenses)
    .set({
      vehicleId: data.vehicleId,
      expenseDate: data.expenseDate,
      category: data.category,
      amount: formatMoneyForDb(data.amount),
      driverName: data.driverName,
      vendor: data.vendor,
      description: data.description,
      notes: data.notes,
    })
    .where(eq(vehicleExpenses.id, id))

  const [updated] = await db
    .select()
    .from(vehicleExpenses)
    .where(eq(vehicleExpenses.id, id))
    .limit(1)

  return mapExpenseRow(updated!, vehicle)
})
