import { asc } from 'drizzle-orm'
import { advantages } from '../../../db/schema'

export default defineEventHandler(async () => {
  const db = useDb()
  const rows = await db
    .select()
    .from(advantages)
    .orderBy(asc(advantages.sortOrder), asc(advantages.id))
  return rows.map(mapAdvantageRow)
})
