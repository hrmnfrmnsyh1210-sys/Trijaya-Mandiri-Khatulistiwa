export default defineEventHandler(async (event) => {
  const rawKey = getRouterParam(event, 'key') || ''
  const key = decodeURIComponent(rawKey)

  const obj = await getProofObject(event, key)
  if (!obj) {
    throw createError({ statusCode: 404, message: 'Foto tidak ditemukan.' })
  }

  setResponseHeader(event, 'Content-Type', obj.contentType)
  setResponseHeader(event, 'Cache-Control', 'public, max-age=31536000, immutable')
  return obj.data
})
