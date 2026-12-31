import { desc } from 'drizzle-orm'
import { driverLoans } from '../../../db/schema'

export default defineEventHandler(async (event) => {
  const db = useDb()
  const query = getQuery(event)

  const driverFilter = typeof query.driver === 'string' ? query.driver.trim().toLowerCase() : ''
  const monthFilter = typeof query.month === 'string' && /^\d{4}-\d{2}$/.test(query.month.trim())
    ? query.month.trim()
    : ''
  const dateFromFilter = typeof query.dateFrom === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(query.dateFrom.trim())
    ? query.dateFrom.trim()
    : ''
  const dateToFilter = typeof query.dateTo === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(query.dateTo.trim())
    ? query.dateTo.trim()
    : ''

  const rows = await db
    .select()
    .from(driverLoans)
    .orderBy(desc(driverLoans.loanDate), desc(driverLoans.id))

  const items = rows
    .map((row) => mapDriverLoanRow(row))
    .filter((item) => {
      if (driverFilter && item.driverName.toLowerCase() !== driverFilter) return false
      if (monthFilter && !item.loanDate.startsWith(monthFilter)) return false
      if (dateFromFilter && item.loanDate < dateFromFilter) return false
      if (dateToFilter && item.loanDate > dateToFilter) return false
      return true
    })

  return {
    items,
    totalAmount: Math.round(items.reduce((sum, item) => sum + item.amount, 0) * 100) / 100,
  }
})
