import { inArray } from 'drizzle-orm'
import { driverLoads } from '../../../db/schema'

export default defineEventHandler(async (event) => {
  const data = await parseRequestBody(event, driverLoadMarkPaidSchema)
  const db = useDb()

  await db
    .update(driverLoads)
    .set({ paymentStatus: data.paymentStatus })
    .where(inArray(driverLoads.id, data.ids))

  return {
    ok: true,
    updatedCount: data.ids.length,
    paymentStatus: data.paymentStatus,
  }
})
