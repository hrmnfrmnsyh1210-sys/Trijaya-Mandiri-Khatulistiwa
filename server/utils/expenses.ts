import { and, eq, ne } from 'drizzle-orm'
import {
  type ExpenseCategory,
  type VehicleExpenseRecord,
  type VehicleRecord,
} from '#shared/expenses'
import { vehicleExpenses, vehicles } from '../db/schema'

type Db = ReturnType<typeof useDb>
type VehicleRow = typeof vehicles.$inferSelect
type VehicleExpenseRow = typeof vehicleExpenses.$inferSelect

const round2 = (value: number) => Math.round((Number(value) || 0) * 100) / 100

export function mapVehicleRow(
  row: VehicleRow,
  stats: { expenseCount?: number; totalExpense?: number } = {},
): VehicleRecord {
  return {
    id: row.id,
    plateNumber: row.plateNumber,
    name: row.name,
    type: row.type,
    driverName: row.driverName,
    notes: row.notes,
    isActive: Boolean(row.isActive),
    expenseCount: stats.expenseCount ?? 0,
    totalExpense: round2(stats.totalExpense ?? 0),
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  }
}

export function mapExpenseRow(
  row: VehicleExpenseRow,
  vehicle?: { plateNumber: string; name: string } | null,
): VehicleExpenseRecord {
  return {
    id: row.id,
    vehicleId: row.vehicleId ?? null,
    vehiclePlateNumber: vehicle?.plateNumber || (row.vehicleId ? '—' : 'Umum'),
    vehicleName: vehicle?.name || (row.vehicleId ? 'Kendaraan dihapus' : 'Tanpa armada'),
    expenseDate: row.expenseDate,
    category: row.category as ExpenseCategory,
    amount: round2(Number(row.amount) || 0),
    driverName: row.driverName,
    vendor: row.vendor,
    description: row.description,
    notes: row.notes,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  }
}

export async function assertUniquePlateNumber(
  db: Db,
  plateNumber: string,
  excludeId?: number,
): Promise<void> {
  const condition = excludeId
    ? and(eq(vehicles.plateNumber, plateNumber), ne(vehicles.id, excludeId))
    : eq(vehicles.plateNumber, plateNumber)
  const [existing] = await db.select({ id: vehicles.id }).from(vehicles).where(condition).limit(1)
  if (existing) {
    throw createError({
      statusCode: 409,
      message: `Nomor polisi ${plateNumber} sudah terdaftar.`,
    })
  }
}

export function formatMoneyForDb(value: number): string {
  return String(round2(value))
}
