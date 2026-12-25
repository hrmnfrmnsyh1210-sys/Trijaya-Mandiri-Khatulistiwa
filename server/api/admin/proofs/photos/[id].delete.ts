import { eq } from 'drizzle-orm'
import { containerProofPhotos } from '../../../../db/schema'

export default defineEventHandler(async (event) => {
  const id = parseIdParam(event)
  const db = useDb()

  const [photo] = await db
    .select()
    .from(containerProofPhotos)
    .where(eq(containerProofPhotos.id, id))
    .limit(1)

  if (!photo) {
    throw createError({ statusCode: 404, message: 'Foto bukti tidak ditemukan.' })
  }

  await deleteProofObject(event, photo.storageKey)
  await db.delete(containerProofPhotos).where(eq(containerProofPhotos.id, id))

  return { ok: true, id }
})
