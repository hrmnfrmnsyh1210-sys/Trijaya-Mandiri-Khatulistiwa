import { siteSettings } from '../../db/schema'

export default defineEventHandler(async () => {
  const db = useDb()
  const rows = await db.select().from(siteSettings)
  return settingsFromRows(rows)
})
