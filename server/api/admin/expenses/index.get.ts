import { desc } from 'drizzle-orm'
import {
  currentMonthIso,
  EXPENSE_CATEGORIES,
  EXPENSE_CATEGORY_LABELS,
  type ExpenseCategory,
  type ExpenseCategoryTotal,
} from '#shared/expenses'
import { vehicleExpenses, vehicles } from '../../../db/schema'

export default defineEventHandler(async (event) => {
  const db = useDb()
  const query = getQuery(event)

  const vehicleIdFilter = query.vehicleId ? Number(query.vehicleId) : null
  const categoryFilter = typeof query.category === 'string' ? query.category.trim() : ''
  const monthFilter = typeof query.month === 'string' && /^\d{4}-\d{2}$/.test(query.month.trim())
    ? query.month.trim()
    : ''
  const searchFilter = typeof query.search === 'string' ? query.search.trim().toLowerCase() : ''

  const [expenseRows, vehicleRows] = await Promise.all([
    db
      .select()
      .from(vehicleExpenses)
      .orderBy(desc(vehicleExpenses.expenseDate), desc(vehicleExpenses.id)),
    db
      .select({
        id: vehicles.id,
        plateNumber: vehicles.plateNumber,
        name: vehicles.name,
      })
      .from(vehicles),
  ])

  const vehicleMap = new Map(vehicleRows.map((v) => [v.id, v]))
  const currentMonth = currentMonthIso()

  let currentMonthAmount = 0
  let currentMonthCount = 0
  for (const row of expenseRows) {
    if (row.expenseDate.startsWith(currentMonth)) {
      currentMonthAmount += Number(row.amount) || 0
      currentMonthCount += 1
    }
  }

  const mapped = expenseRows
    .map((row) => mapExpenseRow(row, row.vehicleId ? vehicleMap.get(row.vehicleId) : null))
    .filter((item) => {
      if (vehicleIdFilter && Number.isInteger(vehicleIdFilter) && item.vehicleId !== vehicleIdFilter) {
        return false
      }
      if (
        categoryFilter
        && (EXPENSE_CATEGORIES as readonly string[]).includes(categoryFilter)
        && item.category !== categoryFilter
      ) {
        return false
      }
      if (monthFilter && !item.expenseDate.startsWith(monthFilter)) {
        return false
      }
      if (searchFilter) {
        const haystack = [
          item.vehiclePlateNumber,
          item.vehicleName,
          EXPENSE_CATEGORY_LABELS[item.category] || item.category,
          item.driverName,
          item.vendor,
          item.description,
          item.notes,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase()
        if (!haystack.includes(searchFilter)) return false
      }
      return true
    })

  const categoryTotals = new Map<ExpenseCategory, ExpenseCategoryTotal>()
  let totalAmount = 0
  for (const item of mapped) {
    totalAmount += item.amount
    const current = categoryTotals.get(item.category) || {
      category: item.category,
      label: EXPENSE_CATEGORY_LABELS[item.category] || item.category,
      total: 0,
      count: 0,
    }
    current.total += item.amount
    current.count += 1
    categoryTotals.set(item.category, current)
  }

  const byCategory = Array.from(categoryTotals.values()).sort((a, b) => b.total - a.total)

  return {
    items: mapped,
    summary: {
      totalAmount: Math.round(totalAmount * 100) / 100,
      totalCount: mapped.length,
      currentMonthAmount: Math.round(currentMonthAmount * 100) / 100,
      currentMonthCount,
      topCategory: byCategory[0] || null,
      byCategory,
    },
  }
})
