import { asc } from 'drizzle-orm'
import { processSteps } from '../../../db/schema'

export default defineEventHandler(async () => {
  const db = useDb()
  const rows = await db
    .select()
    .from(processSteps)
    .orderBy(asc(processSteps.sortOrder), asc(processSteps.id))
  return rows.map(mapStepRow)
})
