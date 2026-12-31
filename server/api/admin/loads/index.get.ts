import { asc, desc } from 'drizzle-orm'
import {
  LOAD_PAYMENT_STATUSES,
  type DriverLoadPhotoRecord,
  type DriverLoadSummaryByDriver,
} from '#shared/loads'
import { driverLoadPhotos, driverLoads, vehicles } from '../../../db/schema'

const round2 = (value: number) => Math.round((Number(value) || 0) * 100) / 100

export default defineEventHandler(async (event) => {
  const db = useDb()
  const query = getQuery(event)

  const monthFilter = typeof query.month === 'string' && /^\d{4}-\d{2}$/.test(query.month.trim())
    ? query.month.trim()
    : ''
  const dateFromFilter = typeof query.dateFrom === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(query.dateFrom.trim())
    ? query.dateFrom.trim()
    : ''
  const dateToFilter = typeof query.dateTo === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(query.dateTo.trim())
    ? query.dateTo.trim()
    : ''
  const driverFilter = typeof query.driver === 'string' ? query.driver.trim().toLowerCase() : ''
  const statusFilter = typeof query.status === 'string' ? query.status.trim() : ''
  const searchFilter = typeof query.search === 'string' ? query.search.trim().toLowerCase() : ''

  const [loadRows, photoRows, vehicleRows] = await Promise.all([
    db
      .select()
      .from(driverLoads)
      .orderBy(desc(driverLoads.loadDate), desc(driverLoads.id)),
    db
      .select()
      .from(driverLoadPhotos)
      .orderBy(asc(driverLoadPhotos.createdAt), asc(driverLoadPhotos.id)),
    db
      .select({
        id: vehicles.id,
        plateNumber: vehicles.plateNumber,
      })
      .from(vehicles),
  ])

  const vehicleMap = new Map(vehicleRows.map((v) => [v.id, v]))
  const photosByLoad = new Map<number, DriverLoadPhotoRecord[]>()

  for (const row of photoRows) {
    const list = photosByLoad.get(row.loadId) || []
    list.push(mapDriverLoadPhotoRow(row))
    photosByLoad.set(row.loadId, list)
  }

  // Kumpulkan daftar nama supir unik dari seluruh catatan (untuk filter/autocomplete).
  const driverSet = new Map<string, string>()
  for (const row of loadRows) {
    const clean = row.driverName.trim()
    if (clean) {
      driverSet.set(clean.toLowerCase(), clean)
    }
  }
  const drivers = Array.from(driverSet.values()).sort((a, b) => a.localeCompare(b, 'id'))

  const mapped = loadRows
    .map((row) =>
      mapDriverLoadRow(
        row,
        row.vehicleId ? vehicleMap.get(row.vehicleId) : null,
        photosByLoad.get(row.id) || [],
      ),
    )
    .filter((item) => {
      if (monthFilter && !item.loadDate.startsWith(monthFilter)) return false
      if (dateFromFilter && item.loadDate < dateFromFilter) return false
      if (dateToFilter && item.loadDate > dateToFilter) return false
      if (driverFilter && item.driverName.toLowerCase() !== driverFilter) return false
      if (
        statusFilter
        && (LOAD_PAYMENT_STATUSES as readonly string[]).includes(statusFilter)
        && item.paymentStatus !== statusFilter
      ) {
        return false
      }
      if (searchFilter) {
        const haystack = [
          item.driverName,
          item.destination,
          item.containerSize,
          item.containerNo,
          item.ownerName,
          item.vehiclePlateNumber,
          item.notes,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase()
        if (!haystack.includes(searchFilter)) return false
      }
      return true
    })

  let count20 = 0
  let count40 = 0
  let count45 = 0
  let totalFee = 0
  let unpaidFee = 0
  let paidFee = 0
  let unpaidCount = 0
  let paidCount = 0

  const byDriverMap = new Map<string, DriverLoadSummaryByDriver>()

  for (const item of mapped) {
    totalFee += item.driverFee
    if (item.containerSize === '40"') count40 += 1
    else if (item.containerSize === '45"') count45 += 1
    else count20 += 1

    if (item.paymentStatus === 'dibayar') {
      paidFee += item.driverFee
      paidCount += 1
    } else {
      unpaidFee += item.driverFee
      unpaidCount += 1
    }

    const key = item.driverName.trim().toLowerCase()
    const current = byDriverMap.get(key) || {
      driverName: item.driverName,
      totalTrips: 0,
      count20: 0,
      count40: 0,
      count45: 0,
      totalFee: 0,
      unpaidFee: 0,
      paidFee: 0,
    }
    current.totalTrips += 1
    if (item.containerSize === '40"') current.count40 += 1
    else if (item.containerSize === '45"') current.count45 += 1
    else current.count20 += 1
    current.totalFee += item.driverFee
    if (item.paymentStatus === 'dibayar') current.paidFee += item.driverFee
    else current.unpaidFee += item.driverFee
    byDriverMap.set(key, current)
  }

  const byDriver = Array.from(byDriverMap.values())
    .map((entry) => ({
      ...entry,
      totalFee: round2(entry.totalFee),
      unpaidFee: round2(entry.unpaidFee),
      paidFee: round2(entry.paidFee),
    }))
    .sort((a, b) => a.driverName.localeCompare(b, 'id'))

  return {
    items: mapped,
    summary: {
      totalTrips: mapped.length,
      count20,
      count40,
      count45,
      totalFee: round2(totalFee),
      unpaidFee: round2(unpaidFee),
      paidFee: round2(paidFee),
      unpaidCount,
      paidCount,
    },
    byDriver,
    drivers,
  }
})
