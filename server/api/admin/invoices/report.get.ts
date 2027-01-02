import { asc, eq } from 'drizzle-orm'
import {
  BULAN_INDONESIA,
  DOCUMENT_STATUS_LABELS,
  formatDateId,
  INVOICE_STATUSES,
  todayIso,
  type InvoiceStatus,
} from '#shared/documents'
import { documents, siteSettings } from '../../../db/schema'

const round2 = (value: number) => Math.round((Number(value) || 0) * 100) / 100

function effectivePaid(status: string, total: number, paidAmount: number): number {
  if (status === 'lunas') return total
  if (status === 'sebagian') return Math.min(Math.max(paidAmount, 0), total)
  return 0
}

function effectiveOutstanding(status: string, total: number, paidAmount: number): number {
  if (status === 'lunas' || status === 'batal') return 0
  if (status === 'sebagian') return Math.max(round2(total - paidAmount), 0)
  return Math.max(total, 0)
}

export default defineEventHandler(async (event) => {
  const db = useDb()
  const query = getQuery(event)
  const now = new Date()
  const defaultYear = String(now.getFullYear())
  const defaultMonth = `${defaultYear}-${String(now.getMonth() + 1).padStart(2, '0')}`

  const modeParam = typeof query.mode === 'string' ? query.mode.trim() : 'month'
  const mode: 'month' | '30_days' | 'year' =
    modeParam === 'year' || modeParam === '30_days'
      ? modeParam
      : 'month'
  const rawMonth = typeof query.month === 'string' && /^\d{4}-\d{2}$/.test(query.month.trim())
    ? query.month.trim()
    : defaultMonth
  const rawYear = typeof query.year === 'string' && /^\d{4}$/.test(query.year.trim())
    ? query.year.trim()
    : defaultYear
  const statusFilter = typeof query.status === 'string' ? query.status.trim() : ''
  const searchFilter = typeof query.search === 'string' ? query.search.trim().toLowerCase() : ''

  const [rows, settingRows] = await Promise.all([
    db
      .select()
      .from(documents)
      .where(eq(documents.type, 'invoice'))
      .orderBy(asc(documents.docDate), asc(documents.id)),
    db.select().from(siteSettings),
  ])
  const settings = settingsFromRows(settingRows)

  const yearSet = new Set<string>([defaultYear, rawYear])
  for (const row of rows) {
    const y = String(row.docDate || '').slice(0, 4)
    if (/^\d{4}$/.test(y)) yearSet.add(y)
  }
  const availableYears = Array.from(yearSet).sort((a, b) => Number(b) - Number(a))

  const periodPrefix = mode === 'year' ? `${rawYear}-` : `${rawMonth}-`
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
  }

  // Filter berdasarkan periode terlebih dahulu (untuk breakdown status & rekap bulanan)
  const inPeriod = rows
    .filter((row) => {
      const dateStr = String(row.docDate || '')
      if (mode === '30_days') return dateStr >= start30 && dateStr <= end30
      return dateStr.startsWith(periodPrefix)
    })
    .map((row) => {
      const total = round2(Number(row.total) || 0)
      const rawPaid = round2(Number(row.paidAmount) || 0)
      const paid = effectivePaid(row.status, total, rawPaid)
      const outstanding = effectiveOutstanding(row.status, total, rawPaid)
      const items = parseDocumentItems(row.items)
      return {
        id: row.id,
        number: row.number,
        docDate: row.docDate,
        status: row.status as InvoiceStatus,
        customerName: row.customerName,
        customerAttn: row.customerAttn,
        subtotal: round2(Number(row.subtotal) || 0),
        discount: round2(Number(row.discount) || 0),
        taxPercent: round2(Number(row.taxPercent) || 0),
        taxAmount: round2(Number(row.taxAmount) || 0),
        total,
        paidAmount: paid,
        outstanding,
        itemCount: items.length,
      }
    })

  // Filter lanjutan (status & pencarian)
  const filtered = inPeriod.filter((item) => {
    if (
      statusFilter
      && (INVOICE_STATUSES as readonly string[]).includes(statusFilter)
      && item.status !== statusFilter
    ) {
      return false
    }
    if (searchFilter) {
      const haystack = [item.number, item.customerName, item.customerAttn]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
      if (!haystack.includes(searchFilter)) return false
    }
    return true
  })

  // Ringkasan dari hasil filter
  let totalBilled = 0
  let totalPaid = 0
  let totalOutstanding = 0
  let cancelledCount = 0

  for (const item of filtered) {
    if (item.status === 'batal') {
      cancelledCount += 1
      continue
    }
    totalBilled += item.total
    totalPaid += item.paidAmount
    totalOutstanding += item.outstanding
  }

  // Breakdown status dari periode (supaya pengguna bisa klik status lain)
  const byStatus = INVOICE_STATUSES.map((status) => {
    const matched = inPeriod.filter((item) => item.status === status)
    return {
      status,
      label: DOCUMENT_STATUS_LABELS[status],
      count: matched.length,
      total: round2(matched.reduce((sum, item) => sum + item.total, 0)),
    }
  })

  // Rekap per bulan (khusus mode tahunan)
  const monthlyBreakdown = mode === 'year'
    ? BULAN_INDONESIA.map((label, idx) => {
        const monthNum = String(idx + 1).padStart(2, '0')
        const monthKey = `${rawYear}-${monthNum}`
        const monthItems = filtered.filter((item) => item.docDate.startsWith(monthKey))
        const active = monthItems.filter((item) => item.status !== 'batal')
        return {
          month: monthKey,
          label,
          count: monthItems.length,
          totalBilled: round2(active.reduce((sum, item) => sum + item.total, 0)),
          totalPaid: round2(active.reduce((sum, item) => sum + item.paidAmount, 0)),
          totalOutstanding: round2(active.reduce((sum, item) => sum + item.outstanding, 0)),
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
    settings,
    summary: {
      totalCount: filtered.length,
      activeCount: filtered.length - cancelledCount,
      cancelledCount,
      totalBilled: round2(totalBilled),
      totalPaid: round2(totalPaid),
      totalOutstanding: round2(totalOutstanding),
      byStatus,
    },
    monthlyBreakdown,
    items: filtered,
  }
})
