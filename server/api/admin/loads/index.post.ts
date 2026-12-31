import { eq } from 'drizzle-orm'
import { driverLoads, vehicles } from '../../../db/schema'

export default defineEventHandler(async (event) => {
  const rawBody = await readBody(event).catch(() => null)
  const db = useDb()

  // Mendukung input batch ({ items: [...] }) atau satu catatan langsung.
  const isBatch = rawBody && typeof rawBody === 'object' && Array.isArray((rawBody as { items?: unknown }).items)
  let entries: Array<{
    loadDate: string
    driverName: string
    containerSize: string
    destination: string
    containerNo: string
    ownerName: string
    vehicleId: number | null
    driverFee: number
    loanAmount: number
    paymentStatus: string
    notes: string
  }>

  if (isBatch) {
    const parsed = driverLoadBatchSchema.safeParse(rawBody)
    if (!parsed.success) {
      const first = parsed.error.issues[0]
      throw createError({
        statusCode: 400,
        message: first?.message || 'Data muatan tidak valid',
      })
    }
    entries = parsed.data.items
  } else {
    const parsed = driverLoadSchema.safeParse(rawBody ?? {})
    if (!parsed.success) {
      const first = parsed.error.issues[0]
      throw createError({
        statusCode: 400,
        message: first?.message || 'Data muatan tidak valid',
      })
    }
    entries = [parsed.data]
  }

  const insertedIds: number[] = []
  const vehicleCache = new Map<number, { plateNumber: string } | null>()

  for (const item of entries) {
    if (item.vehicleId && !vehicleCache.has(item.vehicleId)) {
      const [vehicle] = await db
        .select({ plateNumber: vehicles.plateNumber })
        .from(vehicles)
        .where(eq(vehicles.id, item.vehicleId))
        .limit(1)
      vehicleCache.set(item.vehicleId, vehicle || null)
    }

    const [inserted] = await db
      .insert(driverLoads)
      .values({
        loadDate: item.loadDate,
        driverName: item.driverName,
        containerSize: item.containerSize,
        destination: item.destination,
        containerNo: item.containerNo,
        ownerName: item.ownerName,
        vehicleId: item.vehicleId && vehicleCache.get(item.vehicleId) ? item.vehicleId : null,
        driverFee: formatMoneyForDb(item.driverFee),
        loanAmount: formatMoneyForDb(item.loanAmount),
        paymentStatus: item.paymentStatus,
        notes: item.notes,
      })
      .$returningId()

    if (inserted?.id) {
      insertedIds.push(inserted.id)
    }
  }

  if (!insertedIds.length) {
    throw createError({ statusCode: 500, message: 'Gagal menyimpan catatan muatan.' })
  }

  const rows = await Promise.all(
    insertedIds.map((id) =>
      db.select().from(driverLoads).where(eq(driverLoads.id, id)).limit(1).then((r) => r[0]),
    ),
  )

  const mapped = rows
    .filter((row): row is NonNullable<typeof row> => Boolean(row))
    .map((row) => mapDriverLoadRow(row, row.vehicleId ? vehicleCache.get(row.vehicleId) : null, []))

  setResponseStatus(event, 201)
  return isBatch ? { count: mapped.length, items: mapped } : mapped[0]
})
