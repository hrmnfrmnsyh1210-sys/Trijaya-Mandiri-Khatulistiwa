import { asc } from 'drizzle-orm'
import { vehicleExpenses, vehicles } from '../../../db/schema'

export default defineEventHandler(async () => {
  const db = useDb()

  const [vehicleRows, expenseRows] = await Promise.all([
    db.select().from(vehicles).orderBy(asc(vehicles.plateNumber), asc(vehicles.id)),
    db
      .select({
        vehicleId: vehicleExpenses.vehicleId,
        amount: vehicleExpenses.amount,
      })
      .from(vehicleExpenses),
  ])

  const statsMap = new Map<number, { expenseCount: number; totalExpense: number }>()
  for (const row of expenseRows) {
    if (!row.vehicleId) continue
    const current = statsMap.get(row.vehicleId) || { expenseCount: 0, totalExpense: 0 }
    current.expenseCount += 1
    current.totalExpense += Number(row.amount) || 0
    statsMap.set(row.vehicleId, current)
  }

  return vehicleRows.map((row) => mapVehicleRow(row, statsMap.get(row.id)))
})
