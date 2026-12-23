import { eq } from 'drizzle-orm'
import { services } from '../../../db/schema'

export default defineEventHandler(async (event) => {
  const id = parseIdParam(event)
  const data = await parseRequestBody(event, serviceSchema)
  const db = useDb()

  const [existing] = await db
    .select({ id: services.id })
    .from(services)
    .where(eq(services.id, id))
    .limit(1)

  if (!existing) {
    throw createError({ statusCode: 404, message: 'Layanan tidak ditemukan.' })
  }

  await db
    .update(services)
    .set({
      number: data.number,
      title: data.title,
      tag: data.tag,
      description: data.description,
      icon: data.icon,
      featured: data.featured,
      sortOrder: data.sortOrder,
      isActive: data.isActive,
    })
    .where(eq(services.id, id))

  const [row] = await db.select().from(services).where(eq(services.id, id)).limit(1)
  return mapServiceRow(row!)
})
