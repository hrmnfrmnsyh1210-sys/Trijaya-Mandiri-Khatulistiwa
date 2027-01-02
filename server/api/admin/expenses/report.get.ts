import { asc } from 'drizzle-orm'
import { BULAN_INDONESIA, formatDateId, todayIso } from '#shared/documents'
import {
  currentMonthIso,
  EXPENSE_CATEGORIES,
  EXPENSE_CATEGORY_LABELS,
  type ExpenseCategory,
} from '#shared/expenses'
import { siteSettings, vehicleExpenses, vehicles } from '../../../db/schema'

const round2 = (value: number) => Math.round((Number(value) || 0) * 100) / 100

export default defineEventHandler(async (event) => {
  const db = useDb()
  const query = getQuery(event)
  const now = new Date()
  const defaultYear = String(now.getFullYear())
  const defaultMonth = currentMonthIso(now)

  const modeParam = typeof query.mode === 'string' ? query.mode.trim() : 'month'
  const mode: 'month' | '30_days' | 'year' | 'all' =
    modeParam === 'year' || modeParam === '30_days' || modeParam === 'all'
      ? modeParam
      : 'month'
  const rawMonth = typeof query.month === 'string' && /^\d{4}-\d{2}$/.test(query.month.trim())
    ? query.month.trim()
    : defaultMonth
  const rawYear = typeof query.year === 'string' && /^\d{4}$/.test(query.year.trim())
    ? query.year.trim()
    : defaultYear
  const vehicleIdFilter = query.vehicleId ? Number(query.vehicleId) : null
  const categoryFilter = typeof query.category === 'string' ? query.category.trim() : ''
  const searchFilter = typeof query.search === 'string' ? query.search.trim().toLowerCase() : ''

  const [expenseRows, vehicleRows, settingRows] = await Promise.all([
    db
      .select()
      .from(vehicleExpenses)
      .orderBy(asc(vehicleExpenses.expenseDate), asc(vehicleExpenses.id)),
    db
      .select({ id: vehicles.id, plateNumber: vehicles.plateNumber, name: vehicles.name })
      .from(vehicles)
      .orderBy(asc(vehicles.plateNumber)),
    db.select().from(siteSettings),
  ])

  const settings = settingsFromRows(settingRows)
  const vehicleMap = new Map(vehicleRows.map((v) => [v.id, v]))

  const yearSet = new Set<string>([defaultYear, rawYear])
  for (const row of expenseRows) {
    const y = String(row.expenseDate || '').slice(0, 4)
    if (/^\d{4}$/.test(y)) yearSet.add(y)
  }
  const availableYears = Array.from(yearSet).sort((a, b) => Number(b) - Number(a))

  let periodLabel = `Tahun ${rawYear}`
  let start30 = ''
  let end30 = ''
  if (mode === 'month') {
    const [y, m] = rawMonth.split('-').map(Number)
    periodLabel = `${BULAN_INDONESIA[(m || 1) - 1] || ''} ${y || defaultYear}`.trim()
  } else if (mode === '30_days') {
    const endDate = new Date(now)
    const startDate = new Date(now)
    startDate.setDate(startDate.getDate() - 29)
    start30 = todayIso(startDate)
    end30 = todayIso(endDate)
    periodLabel = `30 Hari Terakhir (${formatDateId(start30)} – ${formatDateId(end30)})`
  } else if (mode === 'all') {
    periodLabel = 'Semua Pengeluaran'
  }

  const periodPrefix = mode === 'year' ? `${rawYear}-` : `${rawMonth}-`
  const inPeriod = expenseRows
    .filter((row) => {
      const dateStr = String(row.expenseDate || '')
      if (mode === 'all') return true
      if (mode === '30_days') return dateStr >= start30 && dateStr <= end30
      return dateStr.startsWith(periodPrefix)
    })
    .map((row) => mapExpenseRow(row, row.vehicleId ? vehicleMap.get(row.vehicleId) : null))

  const filtered = inPeriod.filter((item) => {
    if (vehicleIdFilter && Number.isInteger(vehicleIdFilter) && item.vehicleId !== vehicleIdFilter) {
      return false
    }
    if (
      categoryFilter
      && (EXPENSE_CATEGORIES as readonly string[]).includes(categoryFilter)
      && item.category !== categoryFilter
    ) {
      return false
    }
    if (searchFilter) {
      const haystack = [
        item.vehiclePlateNumber,
        item.vehicleName,
        EXPENSE_CATEGORY_LABELS[item.category] || item.category,
        item.driverName,
        item.vendor,
        item.description,
        item.notes,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
      if (!haystack.includes(searchFilter)) return false
    }
    return true
  })

  let totalAmount = 0
  const byCategoryMap = new Map<ExpenseCategory, { category: ExpenseCategory; label: string; count: number; total: number }>()
  const byVehicleMap = new Map<number, { vehicleId: number; plateNumber: string; name: string; count: number; total: number }>()

  for (const item of filtered) {
    totalAmount += item.amount

    const cat = byCategoryMap.get(item.category) || {
      category: item.category,
      label: EXPENSE_CATEGORY_LABELS[item.category] || item.category,
      count: 0,
      total: 0,
    }
    cat.count += 1
    cat.total = round2(cat.total + item.amount)
    byCategoryMap.set(item.category, cat)

    const vehKey = item.vehicleId ?? 0
    const veh = byVehicleMap.get(vehKey) || {
      vehicleId: vehKey,
      plateNumber: item.vehiclePlateNumber,
      name: item.vehicleName,
      count: 0,
      total: 0,
    }
    veh.count += 1
    veh.total = round2(veh.total + item.amount)
    byVehicleMap.set(vehKey, veh)
  }

  const byCategory = Array.from(byCategoryMap.values()).sort((a, b) => b.total - a.total)
  const byVehicle = Array.from(byVehicleMap.values()).sort((a, b) => b.total - a.total)
  const roundedTotal = round2(totalAmount)

  const monthlyBreakdown = mode === 'year'
    ? BULAN_INDONESIA.map((label, idx) => {
        const monthNum = String(idx + 1).padStart(2, '0')
        const monthKey = `${rawYear}-${monthNum}`
        const monthItems = filtered.filter((item) => item.expenseDate.startsWith(monthKey))
        return {
          month: monthKey,
          label,
          count: monthItems.length,
          total: round2(monthItems.reduce((sum, item) => sum + item.amount, 0)),
        }
      })
    : []

  return {
    period: {
      mode,
      month: rawMonth,
      year: rawYear,
      label: periodLabel,
    },
    availableYears,
    vehicles: vehicleRows,
    settings,
    summary: {
      totalAmount: roundedTotal,
      totalCount: filtered.length,
      avgPerTransaction: filtered.length ? round2(roundedTotal / filtered.length) : 0,
      topCategory: byCategory[0] || null,
      topVehicle: byVehicle[0] || null,
      byCategory,
      byVehicle,
    },
    monthlyBreakdown,
    items: filtered,
  }
})

