import { eq } from 'drizzle-orm'
import { advantages } from '../../../db/schema'

export default defineEventHandler(async (event) => {
  const id = parseIdParam(event)
  const db = useDb()

  const [existing] = await db
    .select({ id: advantages.id })
    .from(advantages)
    .where(eq(advantages.id, id))
    .limit(1)

  if (!existing) {
    throw createError({ statusCode: 404, message: 'Keunggulan tidak ditemukan.' })
  }

  await db.delete(advantages).where(eq(advantages.id, id))
  return { ok: true }
})
