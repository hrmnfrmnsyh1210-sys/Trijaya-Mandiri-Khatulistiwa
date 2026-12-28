import { asc, desc } from 'drizzle-orm'
import {
  WAGE_STATUSES,
  type DriverLoadPhotoRecord,
  type DriverWageSummary,
} from '#shared/loads'
import { driverLoadPhotos, driverLoads, vehicles } from '../../../db/schema'

const round2 = (value: number) => Math.round((Number(value) || 0) * 100) / 100

export default defineEventHandler(async (event) => {
  const db = useDb()
  const query = getQuery(event)

  const monthFilter = typeof query.month === 'string' && /^\d{4}-\d{2}$/.test(query.month.trim())
    ? query.month.trim()
    : ''
  const vehicleIdFilter = query.vehicleId ? Number(query.vehicleId) : null
  const wageStatusFilter = typeof query.wageStatus === 'string' ? query.wageStatus.trim() : ''
  const driverFilter = typeof query.driverName === 'string' ? query.driverName.trim().toLowerCase() : ''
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
      .select({ id: vehicles.id, plateNumber: vehicles.plateNumber, name: vehicles.name })
      .from(vehicles),
  ])

  const vehicleMap = new Map(vehicleRows.map((v) => [v.id, v]))
  const photosByLoad = new Map<number, DriverLoadPhotoRecord[]>()

  for (const row of photoRows) {
    const list = photosByLoad.get(row.loadId) || []
    list.push(mapDriverLoadPhotoRow(row))
    photosByLoad.set(row.loadId, list)
  }

  const mapped = loadRows
    .map((row) =>
      mapDriverLoadRow(
        row,
        row.vehicleId ? vehicleMap.get(row.vehicleId) : null,
        photosByLoad.get(row.id) || [],
      ),
    )
    .filter((item) => {
      if (monthFilter && !item.loadDate.startsWith(monthFilter)) {
        return false
      }
      if (vehicleIdFilter && Number.isInteger(vehicleIdFilter) && item.vehicleId !== vehicleIdFilter) {
        return false
      }
      if (
        wageStatusFilter
        && (WAGE_STATUSES as readonly string[]).includes(wageStatusFilter)
        && item.wageStatus !== wageStatusFilter
      ) {
        return false
      }
      if (driverFilter && item.driverName.toLowerCase() !== driverFilter) {
        return false
      }
      if (searchFilter) {
        const haystack = [
          item.driverName,
          item.containerNo,
          item.vehiclePlateNumber,
          item.vehicleName,
          item.customerName,
          item.origin,
          item.destination,
          item.cargoDesc,
          item.notes,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase()
        if (!haystack.includes(searchFilter)) return false
      }
      return true
    })

  let totalDriverWage = 0
  let paidWage = 0
  let unpaidWage = 0
  let totalRoadMoney = 0
  const byDriverMap = new Map<string, DriverWageSummary>()

  for (const item of mapped) {
    totalDriverWage += item.driverWage
    totalRoadMoney += item.roadMoney
    if (item.wageStatus === 'dibayar') {
      paidWage += item.driverWage
    } else {
      unpaidWage += item.driverWage
    }

    const key = item.driverName.trim() || 'Tanpa Nama'
    const curr = byDriverMap.get(key) || {
      driverName: key,
      loadCount: 0,
      totalWage: 0,
      unpaidWage: 0,
      paidWage: 0,
      totalRoadMoney: 0,
    }
    curr.loadCount += 1
    curr.totalWage = round2(curr.totalWage + item.driverWage)
    curr.totalRoadMoney = round2(curr.totalRoadMoney + item.roadMoney)
    if (item.wageStatus === 'dibayar') {
      curr.paidWage = round2(curr.paidWage + item.driverWage)
    } else {
      curr.unpaidWage = round2(curr.unpaidWage + item.driverWage)
    }
    byDriverMap.set(key, curr)
  }

  const byDriver = Array.from(byDriverMap.values()).sort((a, b) => b.totalWage - a.totalWage)

  return {
    items: mapped,
    summary: {
      totalLoads: mapped.length,
      totalDriverWage: round2(totalDriverWage),
      paidWage: round2(paidWage),
      unpaidWage: round2(unpaidWage),
      totalRoadMoney: round2(totalRoadMoney),
      byDriver,
    },
  }
})
