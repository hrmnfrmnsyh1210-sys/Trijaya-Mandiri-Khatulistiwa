import { asc } from 'drizzle-orm'
import { customers } from '../../../db/schema'

export default defineEventHandler(async () => {
  const db = useDb()
  const rows = await db.select().from(customers).orderBy(asc(customers.name), asc(customers.id))
  return rows.map(mapCustomerRow)
})
