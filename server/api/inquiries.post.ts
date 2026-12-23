import { inquiries } from '../db/schema'

export default defineEventHandler(async (event) => {
  const ip = getRequestIP(event, { xForwardedFor: true }) || 'local'
  const data = await parseRequestBody(event, inquirySchema)

  // Honeypot terisi berarti bot; balas sukses palsu tanpa menyimpan.
  if (data.website) return { ok: true }

  assertRateLimit(`inquiry:${ip}`, 8, 10 * 60 * 1000)

  const db = useDb()
  await db.insert(inquiries).values({
    name: data.name,
    phone: data.phone,
    origin: data.origin,
    destination: data.destination,
    service: data.service,
    message: data.message,
    status: 'baru',
  })

  setResponseStatus(event, 201)
  return { ok: true }
})
