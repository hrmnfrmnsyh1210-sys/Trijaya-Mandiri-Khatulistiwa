import { eq } from 'drizzle-orm'
import { driverLoads, vehicles } from '../../../db/schema'

export default defineEventHandler(async (event) => {
  const id = parseIdParam(event)
  const data = await parseRequestBody(event, driverLoadSchema)
  const db = useDb()

  const [existing] = await db
    .select({ id: driverLoads.id })
    .from(driverLoads)
    .where(eq(driverLoads.id, id))
    .limit(1)
  if (!existing) {
    throw createError({ statusCode: 404, message: 'Catatan muatan tidak ditemukan.' })
  }

  let vehicle: { plateNumber: string } | null = null
  if (data.vehicleId) {
    const [found] = await db
      .select({ plateNumber: vehicles.plateNumber })
      .from(vehicles)
      .where(eq(vehicles.id, data.vehicleId))
      .limit(1)
    if (!found) {
      throw createError({ statusCode: 400, message: 'Kendaraan yang dipilih tidak ditemukan.' })
    }
    vehicle = found
  }

  await db
    .update(driverLoads)
    .set({
      loadDate: data.loadDate,
      driverName: data.driverName,
      containerSize: data.containerSize,
      destination: data.destination,
      containerNo: data.containerNo,
      vehicleId: data.vehicleId,
      driverFee: formatMoneyForDb(data.driverFee),
      paymentStatus: data.paymentStatus,
      notes: data.notes,
    })
    .where(eq(driverLoads.id, id))

  const [updated] = await db
    .select()
    .from(driverLoads)
    .where(eq(driverLoads.id, id))
    .limit(1)

  return mapDriverLoadRow(updated!, vehicle)
})
