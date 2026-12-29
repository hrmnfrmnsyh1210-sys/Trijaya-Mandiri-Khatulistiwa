import { eq } from 'drizzle-orm'
import { vehicleExpenses, vehicles } from '../../../db/schema'

export default defineEventHandler(async (event) => {
  const data = await parseRequestBody(event, vehicleExpenseSchema)
  const db = useDb()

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

  const [inserted] = await db
    .insert(vehicleExpenses)
    .values({
      vehicleId: data.vehicleId,
      expenseDate: data.expenseDate,
      category: data.category,
      amount: formatMoneyForDb(data.amount),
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
