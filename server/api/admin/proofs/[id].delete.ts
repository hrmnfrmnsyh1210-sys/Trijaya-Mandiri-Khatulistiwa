import { eq } from 'drizzle-orm'
import { containerProofJobs, containerProofPhotos } from '../../../db/schema'

export default defineEventHandler(async (event) => {
  const id = parseIdParam(event)
  const db = useDb()

  const [existing] = await db
    .select({ id: containerProofJobs.id })
    .from(containerProofJobs)
    .where(eq(containerProofJobs.id, id))
    .limit(1)

  if (!existing) {
    throw createError({ statusCode: 404, message: 'Tugas bukti kontainer tidak ditemukan.' })
  }

  const photos = await db
    .select({ id: containerProofPhotos.id, storageKey: containerProofPhotos.storageKey })
    .from(containerProofPhotos)
    .where(eq(containerProofPhotos.jobId, id))

  for (const photo of photos) {
    await deleteProofObject(event, photo.storageKey)
  }

  await db.delete(containerProofPhotos).where(eq(containerProofPhotos.jobId, id))
  await db.delete(containerProofJobs).where(eq(containerProofJobs.id, id))

  return { ok: true, id }
})
