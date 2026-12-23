export default defineEventHandler(async (event) => {
  const query = getQuery(event)
  const type = query.type
  if (!isDocumentType(type)) {
    throw createError({ statusCode: 400, message: 'Jenis dokumen tidak valid' })
  }

  const db = useDb()
  return { number: await generateDocumentNumber(db, type) }
})
