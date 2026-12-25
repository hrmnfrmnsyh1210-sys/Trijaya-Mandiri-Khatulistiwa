import { eq } from 'drizzle-orm'
import { containerProofJobs, vehicles } from '../../../db/schema'

export default defineEventHandler(async (event) => {
  const data = await parseRequestBody(event, proofJobSchema)
  const db = useDb()

  let vehicle: { plateNumber: string; name: string } | null = null
  if (data.vehicleId) {
    const [found] = await db
      .select({ plateNumber: vehicles.plateNumber, name: vehicles.name })
      .from(vehicles)
      .where(eq(vehicles.id, data.vehicleId))
      .limit(1)
    if (!found) {
      throw createError({ statusCode: 400, message: 'Kendaraan yang dipilih tidak ditemukan.' })
    }
    vehicle = found
  }

  const token = generateProofToken(12)
  const shareToken = generateProofToken(12)

  const [inserted] = await db
    .insert(containerProofJobs)
    .values({
      token,
      shareToken,
      containerNo: data.containerNo,
      vehicleId: data.vehicleId,
      driverName: data.driverName,
      driverPhone: data.driverPhone,
      customerName: data.customerName,
      origin: data.origin,
      destination: data.destination,
      status: 'aktif',
      notes: data.notes,
    })
    .$returningId()

  if (!inserted?.id) {
    throw createError({ statusCode: 500, message: 'Gagal membuat tugas bukti kontainer.' })
  }

  const [row] = await db
    .select()
    .from(containerProofJobs)
    .where(eq(containerProofJobs.id, inserted.id))
    .limit(1)

  setResponseStatus(event, 201)
  return mapProofJobRow(row!, vehicle, [])
})
