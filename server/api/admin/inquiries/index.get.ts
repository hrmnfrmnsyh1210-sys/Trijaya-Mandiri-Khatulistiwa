import { desc } from 'drizzle-orm'
import { inquiries } from '../../../db/schema'

export default defineEventHandler(async () => {
  const db = useDb()
  return db
    .select()
    .from(inquiries)
    .orderBy(desc(inquiries.createdAt), desc(inquiries.id))
    .limit(200)
})
