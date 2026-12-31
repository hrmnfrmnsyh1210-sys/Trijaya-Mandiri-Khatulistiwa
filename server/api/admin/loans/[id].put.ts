import { eq } from 'drizzle-orm'
import { driverLoans } from '../../../db/schema'

export default defineEventHandler(async (event) => {
  const id = parseIdParam(event)
  const data = await parseRequestBody(event, driverLoanSchema)
  const db = useDb()

  const [existing] = await db
    .select({ id: driverLoans.id })
    .from(driverLoans)
    .where(eq(driverLoans.id, id))
    .limit(1)
  if (!existing) {
    throw createError({ statusCode: 404, message: 'Pinjaman supir tidak ditemukan.' })
  }

  await db
    .update(driverLoans)
    .set({
      loanDate: data.loanDate,
      driverName: data.driverName,
      amount: formatMoneyForDb(data.amount),
      notes: data.notes,
    })
    .where(eq(driverLoans.id, id))

  const [updated] = await db
    .select()
    .from(driverLoans)
    .where(eq(driverLoans.id, id))
    .limit(1)

  return mapDriverLoanRow(updated!)
})
