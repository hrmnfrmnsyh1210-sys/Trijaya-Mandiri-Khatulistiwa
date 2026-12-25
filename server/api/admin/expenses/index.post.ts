import { eq } from 'drizzle-orm'
import { vehicleExpenses, vehicles } from '../../../db/schema'

export default defineEventHandler(async (event) => {
  const data = await parseRequestBody(event, vehicleExpenseSchema)
  const db = useDb()

  const [vehicle] = await db
    .select({ id: vehicles.id, plateNumber: vehicles.plateNumber, name: vehicles.name })
    .from(vehicles)
    .where(eq(vehicles.id, data.vehicleId))
    .limit(1)

  if (!vehicle) {
    throw createError({ statusCode: 400, message: 'Kendaraan yang dipilih tidak ditemukan.' })
  }

  const [inserted] = await db
    .insert(vehicleExpenses)
    .values({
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
    .$returningId()

  if (!inserted?.id) {
    throw createError({ statusCode: 500, message: 'Gagal menyimpan pengeluaran kendaraan.' })
  }

  const [row] = await db
    .select()
    .from(vehicleExpenses)
    .where(eq(vehicleExpenses.id, inserted.id))
    .limit(1)

  setResponseStatus(event, 201)
  return mapExpenseRow(row!, vehicle)
})
