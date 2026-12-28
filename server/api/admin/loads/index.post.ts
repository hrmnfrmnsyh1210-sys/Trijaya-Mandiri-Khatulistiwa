import { eq } from 'drizzle-orm'
import { todayIso } from '#shared/documents'
import { driverLoads, vehicles } from '../../../db/schema'

export default defineEventHandler(async (event) => {
  const data = await parseRequestBody(event, driverLoadSchema)
  const db = useDb()

  let vehicle: { plateNumber: string; name: string } | null = null
  if (data.vehicleId) {
    const [found] = await db
      .select({ plateNumber: vehicles.plateNumber, name: vehicles.name })
      .from(vehicles)
      .where(eq(vehicles.id, data.vehicleId))
      .limit(1)
    if (!found) {
      throw createError({ statusCode: 400, message: 'Kendaraan yang dipilih tidak ditemukan.' })
    }
    vehicle = found
  }

  const paidDate = data.wageStatus === 'dibayar' ? (data.paidDate || todayIso()) : ''

  const [inserted] = await db
    .insert(driverLoads)
    .values({
      loadDate: data.loadDate,
      vehicleId: data.vehicleId,
      driverName: data.driverName,
      containerNo: data.containerNo,
      customerName: data.customerName,
      origin: data.origin,
      destination: data.destination,
      cargoDesc: data.cargoDesc,
      driverWage: formatMoneyForDb(data.driverWage),
      roadMoney: formatMoneyForDb(data.roadMoney),
      wageStatus: data.wageStatus,
      paidDate,
      proofJobId: data.proofJobId,
      notes: data.notes,
    })
    .$returningId()

  if (!inserted?.id) {
    throw createError({ statusCode: 500, message: 'Gagal menyimpan data muatan & gaji supir.' })
  }

  const [row] = await db
    .select()
    .from(driverLoads)
    .where(eq(driverLoads.id, inserted.id))
    .limit(1)

  setResponseStatus(event, 201)
  return mapDriverLoadRow(row!, vehicle, [])
})
