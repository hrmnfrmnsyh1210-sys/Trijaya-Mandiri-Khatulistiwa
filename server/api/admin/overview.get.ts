import { count, desc } from 'drizzle-orm'
import { BULAN_INDONESIA } from '#shared/documents'
import {
  currentMonthIso,
  EXPENSE_CATEGORY_LABELS,
  type ExpenseCategory,
} from '#shared/expenses'
import {
  documents,
  driverLoads,
  driverLoans,
  inquiries,
  vehicleExpenses,
  vehicles,
} from '../../db/schema'

const round2 = (value: number) => Math.round((Number(value) || 0) * 100) / 100

const SHORT_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'] as const

function effectivePaid(status: string, total: number, paidAmount: number): number {
  if (status === 'lunas') return total
  if (status === 'sebagian') return Math.min(Math.max(paidAmount, 0), total)
  return 0
}

export default defineEventHandler(async (event) => {
  const db = useDb()
  const query = getQuery(event)
  const now = new Date()
  const currentYear = String(now.getFullYear())
  const currentMonth = currentMonthIso(now)
  const selectedYear = typeof query.year === 'string' && /^\d{4}$/.test(query.year.trim())
    ? query.year.trim()
    : currentYear

  const [
    statusRows,
    recentInquiries,
    documentRows,
    recentDocuments,
    vehicleRows,
    expenseRows,
    recentExpenses,
    loadRows,
    loanRows,
  ] = await Promise.all([
    db
      .select({ status: inquiries.status, total: count() })
      .from(inquiries)
      .groupBy(inquiries.status),
    db
      .select()
      .from(inquiries)
      .orderBy(desc(inquiries.createdAt), desc(inquiries.id))
      .limit(5),
    db
      .select({
        type: documents.type,
        docDate: documents.docDate,
        status: documents.status,
        total: documents.total,
        paidAmount: documents.paidAmount,
      })
      .from(documents),
    db
      .select({
        id: documents.id,
        type: documents.type,
        number: documents.number,
        docDate: documents.docDate,
        status: documents.status,
        customerName: documents.customerName,
        total: documents.total,
      })
      .from(documents)
      .orderBy(desc(documents.docDate), desc(documents.id))
      .limit(5),
    db
      .select({
        id: vehicles.id,
        plateNumber: vehicles.plateNumber,
        name: vehicles.name,
        isActive: vehicles.isActive,
      })
      .from(vehicles),
    db
      .select({
        expenseDate: vehicleExpenses.expenseDate,
        category: vehicleExpenses.category,
        amount: vehicleExpenses.amount,
      })
      .from(vehicleExpenses),
    db
      .select()
      .from(vehicleExpenses)
      .orderBy(desc(vehicleExpenses.expenseDate), desc(vehicleExpenses.id))
      .limit(5),
    db
      .select({
        loadDate: driverLoads.loadDate,
        driverFee: driverLoads.driverFee,
      })
      .from(driverLoads),
    db
      .select({
        loanDate: driverLoans.loanDate,
        amount: driverLoans.amount,
      })
      .from(driverLoans),
  ])

  const vehicleMap = new Map(vehicleRows.map((v) => [v.id, v]))

  const byInquiryStatus = new Map(statusRows.map((row) => [row.status, Number(row.total)]))
  const newInquiries = byInquiryStatus.get('baru') || 0
  const processedInquiries = byInquiryStatus.get('diproses') || 0
  const doneInquiries = byInquiryStatus.get('selesai') || 0

  const quotationRows = documentRows.filter((row) => row.type === 'penawaran')
  const invoiceRows = documentRows.filter((row) => row.type === 'invoice')
  const openInvoices = invoiceRows.filter((row) => row.status === 'belum_bayar' || row.status === 'sebagian')
  const outstandingAmount = round2(
    openInvoices.reduce(
      (sum, row) => sum + Math.max((Number(row.total) || 0) - (Number(row.paidAmount) || 0), 0),
      0,
    ),
  )

  // Kumpulkan semua tahun yang ada data
  const yearSet = new Set<string>([currentYear, selectedYear])
  for (const row of invoiceRows) {
    const y = String(row.docDate || '').slice(0, 4)
    if (/^\d{4}$/.test(y)) yearSet.add(y)
  }
  for (const row of expenseRows) {
    const y = String(row.expenseDate || '').slice(0, 4)
    if (/^\d{4}$/.test(y)) yearSet.add(y)
  }
  for (const row of loadRows) {
    const y = String(row.loadDate || '').slice(0, 4)
    if (/^\d{4}$/.test(y)) yearSet.add(y)
  }
  for (const row of loanRows) {
    const y = String(row.loanDate || '').slice(0, 4)
    if (/^\d{4}$/.test(y)) yearSet.add(y)
  }
  const availableYears = Array.from(yearSet).sort((a, b) => Number(b) - Number(a))

  // Pendapatan & pengeluaran bulan ini (berdasarkan tanggal hari ini)
  let monthlyBilled = 0
  let monthlyPaid = 0
  let monthlyInvoiceCount = 0
  for (const row of invoiceRows) {
    if (row.status === 'batal') continue
    if (!String(row.docDate || '').startsWith(currentMonth)) continue
    const total = Number(row.total) || 0
    const paid = effectivePaid(row.status, total, Number(row.paidAmount) || 0)
    monthlyBilled += total
    monthlyPaid += paid
    monthlyInvoiceCount += 1
  }

  let monthlyVehicleExpense = 0
  let monthlyExpenseCount = 0
  for (const row of expenseRows) {
    if (!String(row.expenseDate || '').startsWith(currentMonth)) continue
    monthlyVehicleExpense += Number(row.amount) || 0
    monthlyExpenseCount += 1
  }

  let monthlyDriverGross = 0
  let monthlyDriverSalaryCount = 0
  for (const row of loadRows) {
    if (!String(row.loadDate || '').startsWith(currentMonth)) continue
    const fee = Number(row.driverFee) || 0
    if (fee <= 0) continue
    monthlyDriverGross += fee
    monthlyDriverSalaryCount += 1
  }
  let monthlyDriverLoan = 0
  for (const row of loanRows) {
    if (!String(row.loanDate || '').startsWith(currentMonth)) continue
    monthlyDriverLoan += Number(row.amount) || 0
  }

  monthlyBilled = round2(monthlyBilled)
  monthlyPaid = round2(monthlyPaid)
  monthlyVehicleExpense = round2(monthlyVehicleExpense)
  monthlyDriverGross = round2(monthlyDriverGross)
  monthlyDriverLoan = round2(monthlyDriverLoan)
  const monthlyDriverSalary = round2(monthlyDriverGross - monthlyDriverLoan)
  const monthlyExpense = round2(monthlyVehicleExpense + monthlyDriverSalary)
  const monthlyProfit = round2(monthlyPaid - monthlyExpense)

  // Seri 12 bulan untuk tahun terpilih
  const monthlySeries = SHORT_MONTHS.map((shortLabel, idx) => {
    const monthNum = String(idx + 1).padStart(2, '0')
    const key = `${selectedYear}-${monthNum}`

    let billed = 0
    let paid = 0
    let invoiceCount = 0
    for (const row of invoiceRows) {
      if (row.status === 'batal') continue
      if (!String(row.docDate || '').startsWith(key)) continue
      const total = Number(row.total) || 0
      billed += total
      paid += effectivePaid(row.status, total, Number(row.paidAmount) || 0)
      invoiceCount += 1
    }

    let expense = 0
    let expenseCount = 0
    for (const row of expenseRows) {
      if (!String(row.expenseDate || '').startsWith(key)) continue
      expense += Number(row.amount) || 0
      expenseCount += 1
    }

    let driverGross = 0
    let driverSalaryCount = 0
    for (const row of loadRows) {
      if (!String(row.loadDate || '').startsWith(key)) continue
      const fee = Number(row.driverFee) || 0
      if (fee <= 0) continue
      driverGross += fee
      driverSalaryCount += 1
    }
    let driverLoan = 0
    for (const row of loanRows) {
      if (!String(row.loanDate || '').startsWith(key)) continue
      driverLoan += Number(row.amount) || 0
    }

    const rBilled = round2(billed)
    const rPaid = round2(paid)
    const rVehicleExpense = round2(expense)
    const rDriverSalary = round2(driverGross - driverLoan)
    const rExpense = round2(rVehicleExpense + rDriverSalary)

    return {
      month: key,
      shortLabel,
      label: `${BULAN_INDONESIA[idx]} ${selectedYear}`,
      billed: rBilled,
      paid: rPaid,
      vehicleExpense: rVehicleExpense,
      driverSalary: rDriverSalary,
      expense: rExpense,
      profit: round2(rPaid - rExpense),
      profitBilled: round2(rBilled - rExpense),
      invoiceCount,
      expenseCount: expenseCount + driverSalaryCount,
    }
  })

  const yearlyBilled = round2(monthlySeries.reduce((sum, m) => sum + m.billed, 0))
  const yearlyPaid = round2(monthlySeries.reduce((sum, m) => sum + m.paid, 0))
  const yearlyDriverSalary = round2(monthlySeries.reduce((sum, m) => sum + m.driverSalary, 0))
  const yearlyExpense = round2(monthlySeries.reduce((sum, m) => sum + m.expense, 0))
  const yearlyProfit = round2(yearlyPaid - yearlyExpense)

  // Komposisi pengeluaran per kategori untuk tahun terpilih (termasuk Gaji Supir)
  const catMap = new Map<string, { category: string; label: string; total: number; count: number }>()
  for (const row of expenseRows) {
    if (!String(row.expenseDate || '').startsWith(`${selectedYear}-`)) continue
    const cat = row.category as ExpenseCategory
    const curr = catMap.get(cat) || {
      category: cat,
      label: EXPENSE_CATEGORY_LABELS[cat] || cat,
      total: 0,
      count: 0,
    }
    curr.total += Number(row.amount) || 0
    curr.count += 1
    catMap.set(cat, curr)
  }
  let yearlyDriverGross = 0
  let yearlyDriverLoadCount = 0
  for (const row of loadRows) {
    if (!String(row.loadDate || '').startsWith(`${selectedYear}-`)) continue
    const fee = Number(row.driverFee) || 0
    if (fee <= 0) continue
    yearlyDriverGross += fee
    yearlyDriverLoadCount += 1
  }
  let yearlyDriverLoan = 0
  for (const row of loanRows) {
    if (!String(row.loanDate || '').startsWith(`${selectedYear}-`)) continue
    yearlyDriverLoan += Number(row.amount) || 0
  }
  const yearlyDriverNetSalary = round2(yearlyDriverGross - yearlyDriverLoan)
  if (yearlyDriverLoadCount > 0 || yearlyDriverLoan > 0) {
    catMap.set('gaji_supir', {
      category: 'gaji_supir',
      label: 'Gaji Supir (Setelah Pinjaman)',
      total: yearlyDriverNetSalary,
      count: yearlyDriverLoadCount,
    })
  }
  const expenseByCategory = Array.from(catMap.values())
    .map((item) => ({ ...item, total: round2(item.total) }))
    .sort((a, b) => b.total - a.total)

  return {
    database: 'TiDB Cloud Serverless',
    selectedYear,
    currentMonth,
    availableYears,
    stats: {
      inquiries: newInquiries + processedInquiries + doneInquiries,
      newInquiries,
      processedInquiries,
      doneInquiries,
      quotations: quotationRows.length,
      quotationsWaiting: quotationRows.filter((row) => row.status === 'draft' || row.status === 'terkirim').length,
      approvedQuotations: quotationRows.filter((row) => row.status === 'disetujui').length,
      invoices: invoiceRows.length,
      unpaidInvoices: openInvoices.length,
      paidInvoices: invoiceRows.filter((row) => row.status === 'lunas').length,
      outstandingAmount,
      vehicles: vehicleRows.length,
      activeVehicles: vehicleRows.filter((row) => Boolean(row.isActive)).length,
      monthlyBilled,
      monthlyPaid,
      monthlyInvoiceCount,
      monthlyVehicleExpense,
      monthlyDriverGross,
      monthlyDriverLoan,
      monthlyDriverSalary,
      monthlyDriverSalaryCount,
      monthlyExpense,
      monthlyExpenseCount,
      monthlyProfit,
      yearlyBilled,
      yearlyPaid,
      yearlyDriverSalary,
      yearlyExpense,
      yearlyProfit,
    },
    monthlySeries,
    expenseByCategory,
    recentInquiries,
    recentDocuments: recentDocuments.map((row) => ({
      ...row,
      total: round2(Number(row.total) || 0),
    })),
    recentExpenses: recentExpenses.map((row) => {
      const veh = vehicleMap.get(row.vehicleId)
      return {
        id: row.id,
        vehicleId: row.vehicleId,
        vehiclePlateNumber: veh?.plateNumber || '—',
        vehicleName: veh?.name || 'Kendaraan',
        expenseDate: row.expenseDate,
        category: row.category as ExpenseCategory,
        categoryLabel: EXPENSE_CATEGORY_LABELS[row.category as ExpenseCategory] || row.category,
        amount: round2(Number(row.amount) || 0),
        description: row.description,
      }
    }),
  }
})
