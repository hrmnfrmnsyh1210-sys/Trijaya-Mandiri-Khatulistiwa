import { eq } from 'drizzle-orm'
import { customers } from '../../../db/schema'

export default defineEventHandler(async (event) => {
  const id = parseIdParam(event)
  const data = await parseRequestBody(event, customerSchema)
  const db = useDb()

  const [existing] = await db
    .select({ id: customers.id })
    .from(customers)
    .where(eq(customers.id, id))
    .limit(1)
  if (!existing) {
    throw createError({ statusCode: 404, message: 'Pelanggan tidak ditemukan.' })
  }

  await assertUniqueCustomerName(db, data.name, id)

  await db
    .update(customers)
    .set({
      name: data.name,
      contactName: data.contactName,
      phone: data.phone,
      email: data.email,
      address: data.address,
      notes: data.notes,
    })
    .where(eq(customers.id, id))

  const [row] = await db.select().from(customers).where(eq(customers.id, id)).limit(1)
  return mapCustomerRow(row!)
})
