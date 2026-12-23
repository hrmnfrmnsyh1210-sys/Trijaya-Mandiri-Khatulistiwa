import { eq } from 'drizzle-orm'
import { customers } from '../../../db/schema'

export default defineEventHandler(async (event) => {
  const data = await parseRequestBody(event, customerSchema)
  const db = useDb()

  await assertUniqueCustomerName(db, data.name)

  const [inserted] = await db
    .insert(customers)
    .values({
      name: data.name,
      contactName: data.contactName,
      phone: data.phone,
      email: data.email,
      address: data.address,
      notes: data.notes,
    })
    .$returningId()

  if (!inserted?.id) {
    throw createError({ statusCode: 500, message: 'Gagal menyimpan pelanggan.' })
  }

  const [row] = await db.select().from(customers).where(eq(customers.id, inserted.id)).limit(1)
  setResponseStatus(event, 201)
  return mapCustomerRow(row!)
})
