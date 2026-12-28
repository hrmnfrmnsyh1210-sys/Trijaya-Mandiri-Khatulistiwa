import { eq } from 'drizzle-orm'
import { driverLoadPhotos } from '../../../../db/schema'

export default defineEventHandler(async (event) => {
  const photoId = parseIdParam(event)
  const db = useDb()

  const [photo] = await db
    .select()
    .from(driverLoadPhotos)
    .where(eq(driverLoadPhotos.id, photoId))
    .limit(1)

  if (!photo) {
    throw createError({ statusCode: 404, message: 'Foto bukti kontainer tidak ditemukan.' })
  }

  await deleteProofObject(event, photo.storageKey)
  await db.delete(driverLoadPhotos).where(eq(driverLoadPhotos.id, photoId))

  return { ok: true, id: photoId }
})
