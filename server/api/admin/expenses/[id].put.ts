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

  const [vehicle] = await db
    .select({ id: vehicles.id, plateNumber: vehicles.plateNumber, name: vehicles.name })
    .from(vehicles)
    .where(eq(vehicles.id, data.vehicleId))
    .limit(1)
  if (!vehicle) {
    throw createError({ statusCode: 400, message: 'Kendaraan yang dipilih tidak ditemukan.' })
  }

  await db
    .update(vehicleExpenses)
    .set({
      vehicleId: data.vehicleId,
      expenseDate: data.expenseDate,
      category: data.category,
      amount: formatMoneyForDb(data.amount),
      odometer: data.odometer,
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
