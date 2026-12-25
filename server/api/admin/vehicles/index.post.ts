import { eq } from 'drizzle-orm'
import { vehicles } from '../../../db/schema'

export default defineEventHandler(async (event) => {
  const data = await parseRequestBody(event, vehicleSchema)
  const db = useDb()

  await assertUniquePlateNumber(db, data.plateNumber)

  const [inserted] = await db
    .insert(vehicles)
    .values({
      plateNumber: data.plateNumber,
      name: data.name,
      type: data.type,
      driverName: data.driverName,
      notes: data.notes,
      isActive: data.isActive,
    })
    .$returningId()

  if (!inserted?.id) {
    throw createError({ statusCode: 500, message: 'Gagal menyimpan kendaraan.' })
  }

  const [row] = await db.select().from(vehicles).where(eq(vehicles.id, inserted.id)).limit(1)
  setResponseStatus(event, 201)
  return mapVehicleRow(row!)
})
