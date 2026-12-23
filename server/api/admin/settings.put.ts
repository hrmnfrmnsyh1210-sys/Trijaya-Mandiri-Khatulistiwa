import { sql } from 'drizzle-orm'
import { SETTING_KEYS } from '#shared/content'
import { siteSettings } from '../../db/schema'

export default defineEventHandler(async (event) => {
  const data = await parseRequestBody(event, settingsSchema)
  const db = useDb()

  const rows = SETTING_KEYS.map((key) => ({ key, value: data[key] }))

  await db
    .insert(siteSettings)
    .values(rows)
    .onDuplicateKeyUpdate({
      set: { value: sql.raw('VALUES(`value`)') },
    })

  const saved = await db.select().from(siteSettings)
  return settingsFromRows(saved)
})
