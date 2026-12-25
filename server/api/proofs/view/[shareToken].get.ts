import { asc, eq } from 'drizzle-orm'
import { containerProofJobs, containerProofPhotos, vehicles } from '../../../db/schema'

export default defineEventHandler(async (event) => {
  const shareToken = getRouterParam(event, 'shareToken')?.trim()
  if (!shareToken || shareToken.length < 8) {
    throw createError({ statusCode: 400, message: 'Tautan tidak valid.' })
  }

  const db = useDb()
  const [job] = await db
    .select()
    .from(containerProofJobs)
    .where(eq(containerProofJobs.shareToken, shareToken))
    .limit(1)

  if (!job) {
    throw createError({ statusCode: 404, message: 'Dokumentasi kontainer tidak ditemukan.' })
  }

  const [photoRows, vehicleRow] = await Promise.all([
    db
      .select()
      .from(containerProofPhotos)
      .where(eq(containerProofPhotos.jobId, job.id))
      .orderBy(asc(containerProofPhotos.capturedAt), asc(containerProofPhotos.id)),
    job.vehicleId
      ? db
          .select({ plateNumber: vehicles.plateNumber, name: vehicles.name })
          .from(vehicles)
          .where(eq(vehicles.id, job.vehicleId))
          .limit(1)
      : Promise.resolve([]),
  ])

  const vehicle = vehicleRow[0] || null

  return {
    containerNo: job.containerNo,
    vehiclePlateNumber: vehicle?.plateNumber || '',
    vehicleName: vehicle?.name || '',
    driverName: job.driverName,
    customerName: job.customerName,
    origin: job.origin,
    destination: job.destination,
    status: job.status,
    notes: job.notes,
    photos: photoRows.map(mapProofPhotoRow),
  }
})
