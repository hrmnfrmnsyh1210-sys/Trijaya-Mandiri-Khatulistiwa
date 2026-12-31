import type {
  ContainerSize,
  DriverLoadPhotoRecord,
  DriverLoadRecord,
  DriverLoanRecord,
  LoadPaymentStatus,
} from '#shared/loads'
import type { driverLoadPhotos, driverLoads, driverLoans } from '../db/schema'

type DriverLoadRow = typeof driverLoads.$inferSelect
type DriverLoadPhotoRow = typeof driverLoadPhotos.$inferSelect
type DriverLoanRow = typeof driverLoans.$inferSelect

const round2 = (value: number) => Math.round((Number(value) || 0) * 100) / 100

export function mapDriverLoanRow(row: DriverLoanRow): DriverLoanRecord {
  return {
    id: row.id,
    loanDate: row.loanDate,
    driverName: row.driverName,
    amount: round2(Number(row.amount) || 0),
    notes: row.notes,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  }
}

export function mapDriverLoadPhotoRow(row: DriverLoadPhotoRow): DriverLoadPhotoRecord {
  return {
    id: row.id,
    loadId: row.loadId,
    photoUrl: buildProofPhotoUrl(row.storageKey),
    fileName: row.fileName,
    mimeType: row.mimeType,
    fileSize: row.fileSize,
    caption: row.caption,
    createdAt: row.createdAt,
  }
}

export function mapDriverLoadRow(
  row: DriverLoadRow,
  vehicle?: { plateNumber: string } | null,
  photos: DriverLoadPhotoRecord[] = [],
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
    ownerName: row.ownerName || '',
    vehicleId: row.vehicleId ?? null,
    vehiclePlateNumber: vehicle?.plateNumber || '',
    driverFee: round2(Number(row.driverFee) || 0),
    paymentStatus: (row.paymentStatus === 'dibayar' ? 'dibayar' : 'belum_dibayar') as LoadPaymentStatus,
    notes: row.notes,
    photoCount: photos.length,
    photos,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  }
}
