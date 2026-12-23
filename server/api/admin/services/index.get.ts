import { asc } from 'drizzle-orm'
import { services } from '../../../db/schema'

export default defineEventHandler(async () => {
  const db = useDb()
  const rows = await db
    .select()
    .from(services)
    .orderBy(asc(services.sortOrder), asc(services.id))
  return rows.map(mapServiceRow)
})
