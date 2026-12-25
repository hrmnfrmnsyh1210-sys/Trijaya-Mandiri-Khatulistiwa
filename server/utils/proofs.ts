import { randomBytes } from 'node:crypto'
import type {
  ProofJobRecord,
  ProofJobStatus,
  ProofPhotoRecord,
  ProofStage,
} from '#shared/proofs'
import type { containerProofJobs, containerProofPhotos } from '../db/schema'

type JobRow = typeof containerProofJobs.$inferSelect
type PhotoRow = typeof containerProofPhotos.$inferSelect

export function generateProofToken(byteLength = 12): string {
  return randomBytes(byteLength).toString('base64url')
}

export function mapProofPhotoRow(row: PhotoRow): ProofPhotoRecord {
  return {
    id: row.id,
    jobId: row.jobId,
    stage: row.stage as ProofStage,
    photoUrl: buildProofPhotoUrl(row.storageKey),
    mimeType: row.mimeType,
    fileSize: row.fileSize,
    latitude: Number(row.latitude) || 0,
    longitude: Number(row.longitude) || 0,
    accuracyMeters: row.accuracyMeters,
    capturedAt: row.capturedAt,
    notes: row.notes,
    createdAt: row.createdAt,
  }
}

export function mapProofJobRow(
  row: JobRow,
  vehicle: { plateNumber: string; name: string } | null | undefined,
  photos: ProofPhotoRecord[],
): ProofJobRecord {
  return {
    id: row.id,
    token: row.token,
    shareToken: row.shareToken,
    containerNo: row.containerNo,
    vehicleId: row.vehicleId ?? null,
    vehiclePlateNumber: vehicle?.plateNumber || '',
    vehicleName: vehicle?.name || '',
    driverName: row.driverName,
    driverPhone: row.driverPhone,
    customerName: row.customerName,
    origin: row.origin,
    destination: row.destination,
    status: row.status as ProofJobStatus,
    notes: row.notes,
    photoCount: photos.length,
    photos,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  }
}
