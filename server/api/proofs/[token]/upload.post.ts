import { eq } from 'drizzle-orm'
import {
  MAX_GPS_ACCURACY_METERS,
  PROOF_STAGES,
  type ProofStage,
} from '#shared/proofs'
import { containerProofJobs, containerProofPhotos } from '../../../db/schema'

const MAX_FILE_BYTES = 5 * 1024 * 1024 // 5 MB (setelah kompresi biasanya 150-350 KB)
const ALLOWED_MIME = new Set(['image/jpeg', 'image/png', 'image/webp'])

export default defineEventHandler(async (event) => {
  const token = getRouterParam(event, 'token')?.trim()
  if (!token || token.length < 8) {
    throw createError({ statusCode: 400, message: 'Tautan tidak valid.' })
  }

  const db = useDb()
  const [job] = await db
    .select()
    .from(containerProofJobs)
    .where(eq(containerProofJobs.token, token))
    .limit(1)

  if (!job) {
    throw createError({ statusCode: 404, message: 'Tugas bukti kontainer tidak ditemukan.' })
  }
  if (job.status !== 'aktif') {
    throw createError({ statusCode: 409, message: 'Tugas ini sudah ditandai selesai dan tidak menerima unggahan baru.' })
  }

  const parts = await readMultipartFormData(event)
  if (!parts?.length) {
    throw createError({ statusCode: 400, message: 'Data unggahan kosong.' })
  }

  const getField = (name: string) =>
    parts.find((p) => p.name === name && !p.filename)?.data.toString('utf8').trim() || ''

  const filePart = parts.find((p) => p.name === 'photo' && p.data && p.data.length > 0)
  if (!filePart) {
    throw createError({ statusCode: 400, message: 'Foto kontainer wajib dilampirkan.' })
  }

  const mimeType = (filePart.type || 'image/jpeg').toLowerCase()
  if (!ALLOWED_MIME.has(mimeType)) {
    throw createError({ statusCode: 400, message: 'Format foto harus JPG, PNG, atau WebP.' })
  }
  if (filePart.data.length > MAX_FILE_BYTES) {
    throw createError({ statusCode: 400, message: 'Ukuran foto terlalu besar (maksimal 5 MB).' })
  }

  const rawStage = getField('stage')
  if (!(PROOF_STAGES as readonly string[]).includes(rawStage)) {
    throw createError({ statusCode: 400, message: 'Pilih tahap foto kontainer yang valid.' })
  }

  const lat = Number(getField('latitude'))
  const lng = Number(getField('longitude'))
  const accuracy = Number(getField('accuracyMeters'))

  if (
    !Number.isFinite(lat)
    || !Number.isFinite(lng)
    || lat < -90
    || lat > 90
    || lng < -180
    || lng > 180
    || (lat === 0 && lng === 0)
  ) {
    throw createError({
      statusCode: 400,
      message: 'Lokasi GPS wajib diizinkan dan harus valid sebelum mengirim foto.',
    })
  }

  if (!Number.isFinite(accuracy) || accuracy <= 0 || accuracy > MAX_GPS_ACCURACY_METERS) {
    throw createError({
      statusCode: 400,
      message: `Akurasi GPS belum cukup presisi (maksimal ±${MAX_GPS_ACCURACY_METERS} meter). Tunggu sinyal GPS lebih baik di area terbuka.`,
    })
  }

  const rawCapturedAt = getField('capturedAt')
  const parsedDate = rawCapturedAt ? new Date(rawCapturedAt) : new Date()
  if (Number.isNaN(parsedDate.getTime())) {
    throw createError({ statusCode: 400, message: 'Waktu pengambilan foto tidak valid.' })
  }
  const capturedAt = parsedDate.toISOString()

  const notes = getField('notes').slice(0, 500)
  const ext = mimeType === 'image/png' ? 'png' : mimeType === 'image/webp' ? 'webp' : 'jpg'
  const fileToken = generateProofToken(8)
  const storageKey = `proofs/${job.id}/${Date.now()}-${fileToken}.${ext}`

  await storeProofObject(event, storageKey, filePart.data, mimeType)

  const [inserted] = await db
    .insert(containerProofPhotos)
    .values({
      jobId: job.id,
      stage: rawStage as ProofStage,
      storageKey,
      mimeType,
      fileSize: filePart.data.length,
      latitude: lat.toFixed(6),
      longitude: lng.toFixed(6),
      accuracyMeters: Math.round(accuracy),
      capturedAt,
      notes,
    })
    .$returningId()

  if (!inserted?.id) {
    await deleteProofObject(event, storageKey)
    throw createError({ statusCode: 500, message: 'Gagal menyimpan data bukti foto.' })
  }

  const [row] = await db
    .select()
    .from(containerProofPhotos)
    .where(eq(containerProofPhotos.id, inserted.id))
    .limit(1)

  setResponseStatus(event, 201)
  return mapProofPhotoRow(row!)
})
