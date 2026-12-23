import { eq } from 'drizzle-orm'
import { processSteps } from '../../../db/schema'

export default defineEventHandler(async (event) => {
  const data = await parseRequestBody(event, stepSchema)
  const db = useDb()

  const [inserted] = await db
    .insert(processSteps)
    .values({
      number: data.number,
      title: data.title,
      description: data.description,
      icon: data.icon,
      featured: data.featured,
      sortOrder: data.sortOrder,
      isActive: data.isActive,
    })
    .$returningId()

  if (!inserted?.id) {
    throw createError({ statusCode: 500, message: 'Gagal menyimpan langkah proses.' })
  }

  const [row] = await db
    .select()
    .from(processSteps)
    .where(eq(processSteps.id, inserted.id))
    .limit(1)
  setResponseStatus(event, 201)
  return mapStepRow(row!)
})
