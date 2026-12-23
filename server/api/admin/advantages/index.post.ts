import { eq } from 'drizzle-orm'
import { advantages } from '../../../db/schema'

export default defineEventHandler(async (event) => {
  const data = await parseRequestBody(event, advantageSchema)
  const db = useDb()

  const [inserted] = await db
    .insert(advantages)
    .values({
      number: data.number,
      title: data.title,
      description: data.description,
      icon: data.icon,
      sortOrder: data.sortOrder,
      isActive: data.isActive,
    })
    .$returningId()

  if (!inserted?.id) {
    throw createError({ statusCode: 500, message: 'Gagal menyimpan keunggulan.' })
  }

  const [row] = await db
    .select()
    .from(advantages)
    .where(eq(advantages.id, inserted.id))
    .limit(1)
  setResponseStatus(event, 201)
  return mapAdvantageRow(row!)
})
