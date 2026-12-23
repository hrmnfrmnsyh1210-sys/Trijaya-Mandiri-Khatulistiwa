import { eq } from 'drizzle-orm'
import { DOCUMENT_STATUSES } from '#shared/documents'
import { documents } from '../../../../db/schema'

export default defineEventHandler(async (event) => {
  const id = parseIdParam(event)
  const data = await parseRequestBody(event, documentStatusSchema)
  const db = useDb()

  const [existing] = await db.select().from(documents).where(eq(documents.id, id)).limit(1)
  if (!existing) {
    throw createError({ statusCode: 404, message: 'Dokumen tidak ditemukan.' })
  }

  const type = existing.type as 'penawaran' | 'invoice'
  const validStatuses: readonly string[] = DOCUMENT_STATUSES[type]
  if (!validStatuses.includes(data.status)) {
    throw createError({ statusCode: 400, message: 'Status tidak sesuai dengan jenis dokumen.' })
  }

  const total = Number(existing.total) || 0
  let paidInput = data.paidAmount
  if (type === 'invoice' && data.status === 'sebagian' && paidInput === undefined) {
    paidInput = Number(existing.paidAmount) || 0
  }

  if (type === 'invoice' && data.status === 'sebagian') {
    if (!paidInput || paidInput <= 0) {
      throw createError({
        statusCode: 400,
        message: 'Isi jumlah dibayar melalui halaman edit untuk status Dibayar Sebagian.',
      })
    }
    if (paidInput >= total) {
      throw createError({
        statusCode: 400,
        message: 'Jumlah dibayar sudah menutup total. Gunakan status Lunas.',
      })
    }
  }

  const paidAmount = normalizePaidAmount(type, data.status, paidInput, total)

  await db
    .update(documents)
    .set({ status: data.status, paidAmount: moneyColumn(paidAmount) })
    .where(eq(documents.id, id))

  return (await findDocumentWithRelations(db, id))!
})
