import { eq } from 'drizzle-orm'
import { advantages } from '../../../db/schema'

export default defineEventHandler(async (event) => {
  const id = parseIdParam(event)
  const data = await parseRequestBody(event, advantageSchema)
  const db = useDb()

  const [existing] = await db
    .select({ id: advantages.id })
    .from(advantages)
    .where(eq(advantages.id, id))
    .limit(1)

  if (!existing) {
    throw createError({ statusCode: 404, message: 'Keunggulan tidak ditemukan.' })
  }

  await db
    .update(advantages)
    .set({
      number: data.number,
      title: data.title,
      description: data.description,
      icon: data.icon,
      sortOrder: data.sortOrder,
      isActive: data.isActive,
    })
    .where(eq(advantages.id, id))

  const [row] = await db
    .select()
    .from(advantages)
    .where(eq(advantages.id, id))
    .limit(1)
  return mapAdvantageRow(row!)
})
