import { eq } from 'drizzle-orm'
import { driverLoadPhotos, driverLoads } from '../../../../db/schema'

const MAX_FILE_BYTES = 5 * 1024 * 1024 // 5 MB per foto
const ALLOWED_MIME = new Set(['image/jpeg', 'image/png', 'image/webp'])

export default defineEventHandler(async (event) => {
  const loadId = parseIdParam(event)
  const db = useDb()

  const [existing] = await db
    .select({ id: driverLoads.id })
    .from(driverLoads)
    .where(eq(driverLoads.id, loadId))
    .limit(1)

  if (!existing) {
    throw createError({ statusCode: 404, message: 'Data muatan & gaji supir tidak ditemukan.' })
  }

  const parts = await readMultipartFormData(event)
  if (!parts?.length) {
    throw createError({ statusCode: 400, message: 'Tidak ada file foto yang dikirim.' })
  }

  const fileParts = parts.filter((p) => p.name === 'photos' && p.data && p.data.length > 0)
  const singlePart = parts.find((p) => p.name === 'photo' && p.data && p.data.length > 0)
  const files = fileParts.length ? fileParts : singlePart ? [singlePart] : []

  if (!files.length) {
    throw createError({ statusCode: 400, message: 'Pilih minimal satu foto bukti kontainer.' })
  }

  const caption = (
    parts.find((p) => p.name === 'caption' && !p.filename)?.data.toString('utf8').trim() || ''
  ).slice(0, 255)

  const uploaded = []

  for (const file of files) {
    const mimeType = (file.type || 'image/jpeg').toLowerCase()
    if (!ALLOWED_MIME.has(mimeType)) {
      throw createError({ statusCode: 400, message: 'Format foto harus JPG, PNG, atau WebP.' })
    }
    if (file.data.length > MAX_FILE_BYTES) {
      throw createError({ statusCode: 400, message: 'Ukuran foto maksimal 5 MB per file.' })
    }

    const ext = mimeType === 'image/png' ? 'png' : mimeType === 'image/webp' ? 'webp' : 'jpg'
    const token = generateProofToken(8)
    const storageKey = `proofs/loads/${loadId}/${Date.now()}-${token}.${ext}`
    const fileName = (file.filename || `bukti-kontainer.${ext}`).slice(0, 180)

    await storeProofObject(event, storageKey, file.data, mimeType)

    const [inserted] = await db
      .insert(driverLoadPhotos)
      .values({
        loadId,
        storageKey,
        fileName,
        mimeType,
        fileSize: file.data.length,
        caption,
      })
      .$returningId()

    if (!inserted?.id) {
      await deleteProofObject(event, storageKey)
      throw createError({ statusCode: 500, message: 'Gagal menyimpan data foto bukti.' })
    }

    const [row] = await db
      .select()
      .from(driverLoadPhotos)
      .where(eq(driverLoadPhotos.id, inserted.id))
      .limit(1)

    if (row) uploaded.push(mapDriverLoadPhotoRow(row))
  }

  setResponseStatus(event, 201)
  return uploaded
})
