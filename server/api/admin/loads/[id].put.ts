import { asc, eq } from 'drizzle-orm'
import { todayIso } from '#shared/documents'
import { driverLoadPhotos, driverLoads, vehicles } from '../../../db/schema'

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
    throw createError({ statusCode: 404, message: 'Data muatan & gaji supir tidak ditemukan.' })
  }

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

  await db
    .update(driverLoads)
    .set({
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
    .where(eq(driverLoads.id, id))

  const [[updated], photoRows] = await Promise.all([
    db.select().from(driverLoads).where(eq(driverLoads.id, id)).limit(1),
    db
      .select()
      .from(driverLoadPhotos)
      .where(eq(driverLoadPhotos.loadId, id))
      .orderBy(asc(driverLoadPhotos.createdAt), asc(driverLoadPhotos.id)),
  ])

  return mapDriverLoadRow(updated!, vehicle, photoRows.map(mapDriverLoadPhotoRow))
})
