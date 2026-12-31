import { eq } from 'drizzle-orm'
import { driverLoans } from '../../../db/schema'

export default defineEventHandler(async (event) => {
  const data = await parseRequestBody(event, driverLoanSchema)
  const db = useDb()

  const [inserted] = await db
    .insert(driverLoans)
    .values({
      loanDate: data.loanDate,
      driverName: data.driverName,
      amount: formatMoneyForDb(data.amount),
      notes: data.notes,
    })
    .$returningId()

  if (!inserted?.id) {
    throw createError({ statusCode: 500, message: 'Gagal menyimpan pinjaman supir.' })
  }

  const [row] = await db
    .select()
    .from(driverLoans)
    .where(eq(driverLoans.id, inserted.id))
    .limit(1)

  setResponseStatus(event, 201)
  return mapDriverLoanRow(row!)
})
