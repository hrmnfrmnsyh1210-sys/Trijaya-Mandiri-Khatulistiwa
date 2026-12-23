import { eq } from 'drizzle-orm'
import { processSteps } from '../../../db/schema'

export default defineEventHandler(async (event) => {
  const id = parseIdParam(event)
  const db = useDb()

  const [existing] = await db
    .select({ id: processSteps.id })
    .from(processSteps)
    .where(eq(processSteps.id, id))
    .limit(1)

  if (!existing) {
    throw createError({ statusCode: 404, message: 'Langkah proses tidak ditemukan.' })
  }

  await db.delete(processSteps).where(eq(processSteps.id, id))
  return { ok: true }
})
