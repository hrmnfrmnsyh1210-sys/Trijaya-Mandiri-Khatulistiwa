import { siteSettings } from '../../../../db/schema'

export default defineEventHandler(async (event) => {
  const id = parseIdParam(event)
  const db = useDb()

  const document = await findDocumentWithRelations(db, id)
  if (!document) {
    throw createError({ statusCode: 404, message: 'Dokumen tidak ditemukan.' })
  }

  const settingRows = await db.select().from(siteSettings)
  return {
    document,
    settings: settingsFromRows(settingRows),
  }
})
