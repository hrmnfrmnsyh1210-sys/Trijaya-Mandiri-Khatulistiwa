import { eq } from 'drizzle-orm'
import { driverLoadPhotos, driverLoads } from '../../../db/schema'

export default defineEventHandler(async (event) => {
  const id = parseIdParam(event)
  const db = useDb()

  const [existing] = await db
    .select({ id: driverLoads.id })
    .from(driverLoads)
    .where(eq(driverLoads.id, id))
    .limit(1)

  if (!existing) {
    throw createError({ statusCode: 404, message: 'Data muatan & gaji supir tidak ditemukan.' })
  }

  const photos = await db
    .select({ id: driverLoadPhotos.id, storageKey: driverLoadPhotos.storageKey })
    .from(driverLoadPhotos)
    .where(eq(driverLoadPhotos.loadId, id))

  for (const photo of photos) {
    await deleteProofObject(event, photo.storageKey)
  }

  await db.delete(driverLoadPhotos).where(eq(driverLoadPhotos.loadId, id))
  await db.delete(driverLoads).where(eq(driverLoads.id, id))

  return { ok: true, id }
})
