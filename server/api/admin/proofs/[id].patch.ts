import { eq } from 'drizzle-orm'
import { containerProofJobs } from '../../../db/schema'

export default defineEventHandler(async (event) => {
  const id = parseIdParam(event)
  const data = await parseRequestBody(event, proofJobStatusSchema)
  const db = useDb()

  const [existing] = await db
    .select({ id: containerProofJobs.id })
    .from(containerProofJobs)
    .where(eq(containerProofJobs.id, id))
    .limit(1)

  if (!existing) {
    throw createError({ statusCode: 404, message: 'Tugas bukti kontainer tidak ditemukan.' })
  }

  await db
    .update(containerProofJobs)
    .set({ status: data.status })
    .where(eq(containerProofJobs.id, id))

  return { ok: true, id, status: data.status }
})
