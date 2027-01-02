import { asc } from 'drizzle-orm'
import { formatDateId, todayIso } from '#shared/documents'
import { EXPENSE_CATEGORY_LABELS, type ExpenseCategory } from '#shared/expenses'
import {
  documents,
  driverLoads,
  driverLoans,
  siteSettings,
  vehicleExpenses,
  vehicles,
} from '../../db/schema'

const round2 = (value: number) => Math.round((Number(value) || 0) * 100) / 100

function effectivePaid(status: string, total: number, paidAmount: number): number {
  if (status === 'lunas') return total
  if (status === 'sebagian') return Math.min(Math.max(paidAmount, 0), total)
  return 0
}

export default defineEventHandler(async (event) => {
  const db = useDb()
  const query = getQuery(event)
  const now = new Date()

  // Default: bulan berjalan
  const defaultFrom = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`
  const defaultTo = todayIso(now)

  const dateFrom = typeof query.dateFrom === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(query.dateFrom.trim())
    ? query.dateFrom.trim()
    : defaultFrom
  const dateTo = typeof query.dateTo === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(query.dateTo.trim())
    ? query.dateTo.trim()
    : defaultTo

  const start = dateFrom <= dateTo ? dateFrom : dateTo
  const end = dateFrom <= dateTo ? dateTo : dateFrom

  const [documentRows, expenseRows, loadRows, loanRows, vehicleRows, settingRows] = await Promise.all([
    db
      .select({
        id: documents.id,
        type: documents.type,
        number: documents.number,
        docDate: documents.docDate,
        status: documents.status,
        customerName: documents.customerName,
        total: documents.total,
        paidAmount: documents.paidAmount,
      })
      .from(documents)
      .orderBy(asc(documents.docDate), asc(documents.id)),
    db
      .select({
        id: vehicleExpenses.id,
        vehicleId: vehicleExpenses.vehicleId,
        expenseDate: vehicleExpenses.expenseDate,
        category: vehicleExpenses.category,
        amount: vehicleExpenses.amount,
        description: vehicleExpenses.description,
      })
      .from(vehicleExpenses)
      .orderBy(asc(vehicleExpenses.expenseDate), asc(vehicleExpenses.id)),
    db
      .select({
        id: driverLoads.id,
        loadDate: driverLoads.loadDate,
        driverName: driverLoads.driverName,
        containerSize: driverLoads.containerSize,
        destination: driverLoads.destination,
        driverFee: driverLoads.driverFee,
        paymentStatus: driverLoads.paymentStatus,
      })
      .from(driverLoads)
      .orderBy(asc(driverLoads.loadDate), asc(driverLoads.id)),
    db
      .select({
        id: driverLoans.id,
        loanDate: driverLoans.loanDate,
        driverName: driverLoans.driverName,
        amount: driverLoans.amount,
        notes: driverLoans.notes,
      })
      .from(driverLoans)
      .orderBy(asc(driverLoans.loanDate), asc(driverLoans.id)),
    db
      .select({ id: vehicles.id, plateNumber: vehicles.plateNumber, name: vehicles.name })
      .from(vehicles),
    db.select().from(siteSettings),
  ])

  const settings = settingsFromRows(settingRows)
  const vehicleMap = new Map(vehicleRows.map((v) => [v.id, v]))

  const inRange = (iso: string) => iso >= start && iso <= end

  // Invoices
  const invoices = documentRows
    .filter((row) => row.type === 'invoice' && row.status !== 'batal' && inRange(String(row.docDate || '')))
    .map((row) => {
      const total = round2(Number(row.total) || 0)
      const paid = round2(effectivePaid(row.status, total, Number(row.paidAmount) || 0))
      return {
        id: row.id,
        number: row.number,
        docDate: row.docDate,
        customerName: row.customerName,
        status: row.status,
        total,
        paidAmount: paid,
      }
    })

  const totalBilled = round2(invoices.reduce((sum, inv) => sum + inv.total, 0))
  const totalPaid = round2(invoices.reduce((sum, inv) => sum + inv.paidAmount, 0))

  // Vehicle expenses
  const expenses = expenseRows
    .filter((row) => inRange(String(row.expenseDate || '')))
    .map((row) => {
      const veh = vehicleMap.get(row.vehicleId)
      return {
        id: row.id,
        expenseDate: row.expenseDate,
        vehiclePlateNumber: veh?.plateNumber || '—',
        category: row.category as ExpenseCategory,
        categoryLabel: EXPENSE_CATEGORY_LABELS[row.category as ExpenseCategory] || row.category,
        description: row.description,
        amount: round2(Number(row.amount) || 0),
      }
    })

  const vehicleExpenseTotal = round2(expenses.reduce((sum, e) => sum + e.amount, 0))

  // Driver salaries from muatan
  const loads = loadRows
    .filter((row) => inRange(String(row.loadDate || '')))
    .map((row) => ({
      id: row.id,
      loadDate: row.loadDate,
      driverName: row.driverName,
      containerSize: row.containerSize,
      destination: row.destination,
      driverFee: round2(Number(row.driverFee) || 0),
      paymentStatus: row.paymentStatus,
    }))

  const driverGrossSalaryTotal = round2(loads.reduce((sum, l) => sum + l.driverFee, 0))

  // Driver loans in range
  const loans = loanRows
    .filter((row) => inRange(String(row.loanDate || '')))
    .map((row) => ({
      id: row.id,
      loanDate: row.loanDate,
      driverName: row.driverName,
      amount: round2(Number(row.amount) || 0),
      notes: row.notes,
    }))

  const driverLoanTotal = round2(loans.reduce((sum, l) => sum + l.amount, 0))
  const driverSalaryTotal = round2(driverGrossSalaryTotal - driverLoanTotal)
  const totalExpense = round2(vehicleExpenseTotal + driverSalaryTotal)
  const profit = round2(totalPaid - totalExpense)
  const profitBilled = round2(totalBilled - totalExpense)

  // Category breakdown (including net Gaji Supir after loans)
  const catMap = new Map<string, { category: string; label: string; count: number; total: number }>()
  for (const e of expenses) {
    const curr = catMap.get(e.category) || {
      category: e.category,
      label: e.categoryLabel,
      count: 0,
      total: 0,
    }
    curr.count += 1
    curr.total = round2(curr.total + e.amount)
    catMap.set(e.category, curr)
  }
  const paidLoadRows = loads.filter((l) => l.driverFee > 0)
  if (paidLoadRows.length || loans.length) {
    catMap.set('gaji_supir', {
      category: 'gaji_supir',
      label: 'Gaji Supir (Setelah Pinjaman)',
      count: paidLoadRows.length,
      total: driverSalaryTotal,
    })
  }
  const expenseByCategory = Array.from(catMap.values()).sort((a, b) => b.total - a.total)

  const periodLabel = start === end
    ? formatDateId(start)
    : `${formatDateId(start)} – ${formatDateId(end)}`

  return {
    period: {
      dateFrom: start,
      dateTo: end,
      label: periodLabel,
    },
    settings,
    summary: {
      invoiceCount: invoices.length,
      totalBilled,
      totalPaid,
      vehicleExpenseCount: expenses.length,
      vehicleExpenseTotal,
      loadCount: loads.length,
      driverSalaryCount: paidLoadRows.length,
      driverGrossSalaryTotal,
      driverLoanCount: loans.length,
      driverLoanTotal,
      driverSalaryTotal,
      totalExpense,
      profit,
      profitBilled,
    },
    expenseByCategory,
    invoices,
    expenses,
    loads,
    loans,
  }
})
