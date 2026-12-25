import { asc, eq } from 'drizzle-orm'
import { containerProofJobs, containerProofPhotos, vehicles } from '../../db/schema'

export default defineEventHandler(async (event) => {
  const token = getRouterParam(event, 'token')?.trim()
  if (!token || token.length < 8) {
    throw createError({ statusCode: 400, message: 'Tautan tidak valid.' })
  }

  const db = useDb()
  const [job] = await db
    .select()
    .from(containerProofJobs)
    .where(eq(containerProofJobs.token, token))
    .limit(1)

  if (!job) {
    throw createError({ statusCode: 404, message: 'Tugas bukti kontainer tidak ditemukan atau tautan sudah tidak berlaku.' })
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
