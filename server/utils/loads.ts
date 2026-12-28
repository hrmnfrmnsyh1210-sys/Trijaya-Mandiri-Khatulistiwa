import type {
  DriverLoadPhotoRecord,
  DriverLoadRecord,
  WageStatus,
} from '#shared/loads'
import type { driverLoadPhotos, driverLoads } from '../db/schema'

type LoadRow = typeof driverLoads.$inferSelect
type LoadPhotoRow = typeof driverLoadPhotos.$inferSelect

const round2 = (value: number) => Math.round((Number(value) || 0) * 100) / 100

export function mapDriverLoadPhotoRow(row: LoadPhotoRow): DriverLoadPhotoRecord {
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
  row: LoadRow,
  vehicle: { plateNumber: string; name: string } | null | undefined,
  photos: DriverLoadPhotoRecord[],
): DriverLoadRecord {
  return {
    id: row.id,
    loadDate: row.loadDate,
    vehicleId: row.vehicleId ?? null,
    vehiclePlateNumber: vehicle?.plateNumber || '',
    vehicleName: vehicle?.name || '',
    driverName: row.driverName,
    containerNo: row.containerNo,
    customerName: row.customerName,
    origin: row.origin,
    destination: row.destination,
    cargoDesc: row.cargoDesc,
    driverWage: round2(Number(row.driverWage) || 0),
    roadMoney: round2(Number(row.roadMoney) || 0),
    wageStatus: (row.wageStatus === 'dibayar' ? 'dibayar' : 'belum_dibayar') as WageStatus,
    paidDate: row.paidDate,
    proofJobId: row.proofJobId ?? null,
    notes: row.notes,
    photoCount: photos.length,
    photos,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  }
}
