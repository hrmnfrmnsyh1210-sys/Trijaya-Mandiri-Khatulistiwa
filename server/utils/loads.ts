import type { ContainerSize, DriverLoadRecord, LoadPaymentStatus } from '#shared/loads'
import type { driverLoads } from '../db/schema'

type DriverLoadRow = typeof driverLoads.$inferSelect

const round2 = (value: number) => Math.round((Number(value) || 0) * 100) / 100

export function mapDriverLoadRow(
  row: DriverLoadRow,
  vehicle?: { plateNumber: string } | null,
): DriverLoadRecord {
  return {
    id: row.id,
    loadDate: row.loadDate,
    driverName: row.driverName,
    containerSize: (row.containerSize === '40"' || row.containerSize === '45"'
      ? row.containerSize
      : '20"') as ContainerSize,
    destination: row.destination,
    containerNo: row.containerNo,
    vehicleId: row.vehicleId ?? null,
    vehiclePlateNumber: vehicle?.plateNumber || '',
    driverFee: round2(Number(row.driverFee) || 0),
    paymentStatus: (row.paymentStatus === 'dibayar' ? 'dibayar' : 'belum_dibayar') as LoadPaymentStatus,
    notes: row.notes,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  }
}
