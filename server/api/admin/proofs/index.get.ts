import { asc, desc } from 'drizzle-orm'
import type { ProofPhotoRecord } from '#shared/proofs'
import { containerProofJobs, containerProofPhotos, vehicles } from '../../../db/schema'

export default defineEventHandler(async () => {
  const db = useDb()

  const [jobRows, photoRows, vehicleRows] = await Promise.all([
    db
      .select()
      .from(containerProofJobs)
      .orderBy(desc(containerProofJobs.createdAt), desc(containerProofJobs.id)),
    db
      .select()
      .from(containerProofPhotos)
      .orderBy(asc(containerProofPhotos.capturedAt), asc(containerProofPhotos.id)),
    db
      .select({ id: vehicles.id, plateNumber: vehicles.plateNumber, name: vehicles.name })
      .from(vehicles),
  ])

  const vehicleMap = new Map(vehicleRows.map((v) => [v.id, v]))
  const photosByJob = new Map<number, ProofPhotoRecord[]>()

  for (const row of photoRows) {
    const list = photosByJob.get(row.jobId) || []
    list.push(mapProofPhotoRow(row))
    photosByJob.set(row.jobId, list)
  }

  return jobRows.map((row) =>
    mapProofJobRow(
      row,
      row.vehicleId ? vehicleMap.get(row.vehicleId) : null,
      photosByJob.get(row.id) || [],
    ),
  )
})
