import { asc } from 'drizzle-orm'
import { BULAN_INDONESIA, formatDateId } from '#shared/documents'
import { LOAD_PAYMENT_STATUSES } from '#shared/loads'
import { driverLoads, driverLoans, siteSettings, vehicles } from '../../../db/schema'

const round2 = (value: number) => Math.round((Number(value) || 0) * 100) / 100

export default defineEventHandler(async (event) => {
  const db = useDb()
  const query = getQuery(event)

  const driverQuery = typeof query.driver === 'string' ? query.driver.trim() : ''
  const monthFilter = typeof query.month === 'string' && /^\d{4}-\d{2}$/.test(query.month.trim())
    ? query.month.trim()
    : ''
  const dateFromFilter = typeof query.dateFrom === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(query.dateFrom.trim())
    ? query.dateFrom.trim()
    : ''
  const dateToFilter = typeof query.dateTo === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(query.dateTo.trim())
    ? query.dateTo.trim()
    : ''
  const statusFilter = typeof query.status === 'string' ? query.status.trim() : ''

  const [loadRows, loanRows, vehicleRows, settingRows] = await Promise.all([
    db
      .select()
      .from(driverLoads)
      .orderBy(asc(driverLoads.loadDate), asc(driverLoads.id)),
    db
      .select()
      .from(driverLoans)
      .orderBy(asc(driverLoans.loanDate), asc(driverLoans.id)),
    db
      .select({ id: vehicles.id, plateNumber: vehicles.plateNumber })
      .from(vehicles),
    db.select().from(siteSettings),
  ])

  const settings = settingsFromRows(settingRows)
  const vehicleMap = new Map(vehicleRows.map((v) => [v.id, v]))

  const driverSet = new Map<string, string>()
  for (const row of [...loadRows, ...loanRows]) {
    const clean = row.driverName.trim()
    if (clean) driverSet.set(clean.toLowerCase(), clean)
  }
  const drivers = Array.from(driverSet.values()).sort((a, b) => a.localeCompare(b, 'id'))

  const normalizedDriver = driverQuery.toLowerCase()
  const items = loadRows
    .map((row) => mapDriverLoadRow(row, row.vehicleId ? vehicleMap.get(row.vehicleId) : null))
    .filter((item) => {
      if (normalizedDriver && item.driverName.toLowerCase() !== normalizedDriver) return false
      if (monthFilter && !item.loadDate.startsWith(monthFilter)) return false
      if (dateFromFilter && item.loadDate < dateFromFilter) return false
      if (dateToFilter && item.loadDate > dateToFilter) return false
      if (
        statusFilter
        && (LOAD_PAYMENT_STATUSES as readonly string[]).includes(statusFilter)
        && item.paymentStatus !== statusFilter
      ) {
        return false
      }
      return true
    })

  let count20 = 0
  let count40 = 0
  let count45 = 0
  let totalFee = 0
  let unpaidFee = 0
  let paidFee = 0

  for (const item of items) {
    totalFee += item.driverFee
    if (item.containerSize === '40"') count40 += 1
    else if (item.containerSize === '45"') count45 += 1
    else count20 += 1
    if (item.paymentStatus === 'dibayar') paidFee += item.driverFee
    else unpaidFee += item.driverFee
  }

  const loans = loanRows
    .map((row) => mapDriverLoanRow(row))
    .filter((loan) => {
      if (normalizedDriver && loan.driverName.toLowerCase() !== normalizedDriver) return false
      if (monthFilter && !loan.loanDate.startsWith(monthFilter)) return false
      if (dateFromFilter && loan.loanDate < dateFromFilter) return false
      if (dateToFilter && loan.loanDate > dateToFilter) return false
      return true
    })

  const totalLoan = loans.reduce((sum, loan) => sum + loan.amount, 0)

  let periodLabel = 'Semua Periode'
  if (dateFromFilter && dateToFilter) {
    periodLabel = dateFromFilter === dateToFilter
      ? formatDateId(dateFromFilter)
      : `${formatDateId(dateFromFilter)} – ${formatDateId(dateToFilter)}`
  } else if (dateFromFilter) {
    periodLabel = `Mulai ${formatDateId(dateFromFilter)}`
  } else if (dateToFilter) {
    periodLabel = `Sampai ${formatDateId(dateToFilter)}`
  } else if (monthFilter) {
    const [y, m] = monthFilter.split('-').map(Number)
    periodLabel = `${BULAN_INDONESIA[(m || 1) - 1] || ''} ${y || ''}`.trim()
  }

  const matchedDriverName = driverQuery
    ? (driverSet.get(normalizedDriver) || driverQuery)
    : 'Semua Supir'

  return {
    driverName: matchedDriverName,
    periodLabel,
    drivers,
    settings,
    summary: {
      totalTrips: items.length,
      count20,
      count40,
      count45,
      totalFee: round2(totalFee),
      totalLoan: round2(totalLoan),
      netAmount: round2(totalFee - totalLoan),
      unpaidFee: round2(unpaidFee),
      paidFee: round2(paidFee),
      unpaidIds: items.filter((item) => item.paymentStatus !== 'dibayar').map((item) => item.id),
    },
    items,
    loans,
  }
})
