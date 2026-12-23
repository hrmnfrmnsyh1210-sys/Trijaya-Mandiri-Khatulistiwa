import { eq } from 'drizzle-orm'
import { services } from '../../../db/schema'

export default defineEventHandler(async (event) => {
  const data = await parseRequestBody(event, serviceSchema)
  const db = useDb()

  const [inserted] = await db
    .insert(services)
    .values({
      number: data.number,
      title: data.title,
      tag: data.tag,
      description: data.description,
      icon: data.icon,
      featured: data.featured,
      sortOrder: data.sortOrder,
      isActive: data.isActive,
    })
    .$returningId()

  if (!inserted?.id) {
    throw createError({ statusCode: 500, message: 'Gagal menyimpan layanan.' })
  }

  const [row] = await db.select().from(services).where(eq(services.id, inserted.id)).limit(1)
  setResponseStatus(event, 201)
  return mapServiceRow(row!)
})
