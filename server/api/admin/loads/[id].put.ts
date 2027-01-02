import { asc, eq } from 'drizzle-orm'
import { driverLoadPhotos, driverLoads, vehicles } from '../../../db/schema'

export default defineEventHandler(async (event) => {
  const id = parseIdParam(event)
  const rawBody = await readBody(event).catch(() => null)
  const hasOwnerName = Boolean(
    rawBody && typeof rawBody === 'object' && Object.prototype.hasOwnProperty.call(rawBody, 'ownerName'),
  )
  const parsed = driverLoadSchema.safeParse(rawBody ?? {})
  if (!parsed.success) {
    const first = parsed.error.issues[0]
    throw createError({
      statusCode: 400,
      message: first?.message || 'Data yang dikirim tidak valid',
      data: {
        issues: parsed.error.issues.map((issue) => ({
          path: issue.path.join('.'),
          message: issue.message,
        })),
      },
    })
  }
  const data = parsed.data
  const db = useDb()

  const [existing] = await db
    .select({ id: driverLoads.id, ownerName: driverLoads.ownerName })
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
      ownerName: hasOwnerName ? data.ownerName : existing.ownerName,
      vehicleId: data.vehicleId,
      driverFee: formatMoneyForDb(data.driverFee),
      paymentStatus: data.paymentStatus,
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
