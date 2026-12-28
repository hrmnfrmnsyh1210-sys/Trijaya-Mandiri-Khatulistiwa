import { eq } from 'drizzle-orm'
import { todayIso } from '#shared/documents'
import { driverLoads } from '../../../db/schema'

export default defineEventHandler(async (event) => {
  const id = parseIdParam(event)
  const data = await parseRequestBody(event, driverLoadWageStatusSchema)
  const db = useDb()

  const [existing] = await db
    .select({ id: driverLoads.id })
    .from(driverLoads)
    .where(eq(driverLoads.id, id))
    .limit(1)

  if (!existing) {
    throw createError({ statusCode: 404, message: 'Data muatan & gaji supir tidak ditemukan.' })
  }

  const paidDate = data.wageStatus === 'dibayar' ? (data.paidDate || todayIso()) : ''

  await db
    .update(driverLoads)
    .set({
      wageStatus: data.wageStatus,
      paidDate,
    })
    .where(eq(driverLoads.id, id))

  return { ok: true, id, wageStatus: data.wageStatus, paidDate }
})
