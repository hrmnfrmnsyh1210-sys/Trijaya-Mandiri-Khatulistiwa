import { eq } from 'drizzle-orm'
import { processSteps } from '../../../db/schema'

export default defineEventHandler(async (event) => {
  const id = parseIdParam(event)
  const data = await parseRequestBody(event, stepSchema)
  const db = useDb()

  const [existing] = await db
    .select({ id: processSteps.id })
    .from(processSteps)
    .where(eq(processSteps.id, id))
    .limit(1)

  if (!existing) {
    throw createError({ statusCode: 404, message: 'Langkah proses tidak ditemukan.' })
  }

  await db
    .update(processSteps)
    .set({
      number: data.number,
      title: data.title,
      description: data.description,
      icon: data.icon,
      featured: data.featured,
      sortOrder: data.sortOrder,
      isActive: data.isActive,
    })
    .where(eq(processSteps.id, id))

  const [row] = await db
    .select()
    .from(processSteps)
    .where(eq(processSteps.id, id))
    .limit(1)
  return mapStepRow(row!)
})
