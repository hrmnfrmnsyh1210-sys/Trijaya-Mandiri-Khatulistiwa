<script setup lang="ts">
import {
  ArrowUpRight,
  Clock,
  Download,
  FileBarChart2,
  FileText,
  MessageSquareText,
  Printer,
  ReceiptText,
  RefreshCw,
  TrendingDown,
  TrendingUp,
  Truck,
  Users,
  Wallet,
} from 'lucide-vue-next'
import {
  DOCUMENT_STATUS_LABELS,
  formatDateId,
  formatRupiah,
  todayIso,
  type DocumentStatus,
} from '#shared/documents'
import {
  EXPENSE_CATEGORY_BADGE_CLASSES,
  type ExpenseCategory,
} from '#shared/expenses'

useHead({ title: 'Dashboard · Admin Trijaya Mandiri' })
definePageMeta({ layout: 'admin', middleware: 'auth' })

interface MonthlyPoint {
  month: string
  shortLabel: string
  label: string
  billed: number
  paid: number
  expense: number
  profit: number
  profitBilled: number
  invoiceCount: number
  expenseCount: number
}

interface CategoryPoint {
  category: ExpenseCategory
  label: string
  total: number
  count: number
}

interface Overview {
  database: string
  selectedYear: string
  currentMonth: string
  availableYears: string[]
  stats: {
    inquiries: number
    newInquiries: number
    processedInquiries: number
    doneInquiries: number
    quotations: number
    quotationsWaiting: number
    approvedQuotations: number
    invoices: number
    unpaidInvoices: number
    paidInvoices: number
    outstandingAmount: number
    vehicles: number
    activeVehicles: number
    monthlyBilled: number
    monthlyPaid: number
    monthlyInvoiceCount: number
    monthlyVehicleExpense?: number
  monthlyDriverSalary?: number
  monthlyDriverSalaryCount?: number
  monthlyExpense: number
    monthlyExpenseCount: number
    monthlyProfit: number
    yearlyBilled: number
    yearlyPaid: number
    yearlyExpense: number
    yearlyProfit: number
  }
  monthlySeries: MonthlyPoint[]
  expenseByCategory: CategoryPoint[]
  recentInquiries: Array<{
    id: number
    name: string
    origin: string
    destination: string
    status: string
    createdAt: string
  }>
  recentDocuments: Array<{
    id: number
    type: string
    number: string
    docDate: string
    status: string
    customerName: string
    total: number
  }>
  recentExpenses: Array<{
    id: number
    vehicleId: number
    vehiclePlateNumber: string
    vehicleName: string
    expenseDate: string
    category: ExpenseCategory
    categoryLabel: string
    amount: number
    description: string
  }>
}

const { user } = useUserSession()
const selectedYear = ref(String(new Date().getFullYear()))
const chartMetric = ref<'paid' | 'billed'>('paid')
const hoveredMonthIdx = ref<number | null>(null)
const hoveredCat = ref<string | null>(null)

const { data, pending, error, refresh } = await useFetch<Overview>('/api/admin/overview', {
  key: 'admin-dashboard-overview',
  query: computed(() => ({ year: selectedYear.value })),
})

/* ---------------- Laporan Ringkasan (Filter Mingguan / Tanggal) ---------------- */
const toLocalIso = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

const getThisWeekRange = () => {
  const now = new Date()
  const day = now.getDay()
  const diffToMonday = day === 0 ? -6 : 1 - day
  const monday = new Date(now)
  monday.setDate(now.getDate() + diffToMonday)
  const sunday = new Date(monday)
  sunday.setDate(monday.getDate() + 6)
  return { from: toLocalIso(monday), to: toLocalIso(sunday) }
}

const getThisMonthRange = () => {
  const now = new Date()
  const from = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`
  return { from, to: todayIso(now) }
}

const getLast30DaysRange = () => {
  const end = new Date()
  const start = new Date(end)
  start.setDate(start.getDate() - 29)
  return { from: toLocalIso(start), to: toLocalIso(end) }
}

const initialWeek = getThisWeekRange()
const reportPreset = ref<'week' | '30_days' | 'month' | 'custom'>('week')
const reportFrom = ref(initialWeek.from)
const reportTo = ref(initialWeek.to)

const setReportPreset = (preset: 'week' | '30_days' | 'month') => {
  reportPreset.value = preset
  const range = preset === 'week'
    ? getThisWeekRange()
    : preset === '30_days'
      ? getLast30DaysRange()
      : getThisMonthRange()
  reportFrom.value = range.from
  reportTo.value = range.to
}

interface SummaryReportData {
  period: { dateFrom: string; dateTo: string; label: string }
  summary: {
    invoiceCount: number
    totalBilled: number
    totalPaid: number
    vehicleExpenseCount: number
    vehicleExpenseTotal: number
    loadCount: number
    driverSalaryCount: number
    driverGrossSalaryTotal?: number
    driverLoanCount?: number
    driverLoanTotal?: number
    driverSalaryTotal: number
    totalExpense: number
    profit: number
    profitBilled: number
  }
}

const { data: periodReportData, pending: periodReportPending, refresh: refreshPeriodReport } = await useFetch<SummaryReportData>(
  '/api/admin/summary-report',
  {
    key: 'admin-dashboard-summary-report',
    query: computed(() => ({
      dateFrom: reportFrom.value,
      dateTo: reportTo.value,
    })),
  },
)

const periodSummary = computed(() => periodReportData.value?.summary ?? null)
const reportPeriodTag = computed(() => {
  if (reportPreset.value === 'week') return 'Minggu Ini'
  if (reportPreset.value === '30_days') return '30 Hari'
  if (reportPreset.value === 'month') return 'Bulan Ini'
  return 'Periode Dipilih'
})
const refreshAll = () => Promise.all([refresh(), refreshPeriodReport()])
const summaryPrintUrl = computed(
  () => `/admin/cetak/laporan-ringkasan?dateFrom=${encodeURIComponent(reportFrom.value)}&dateTo=${encodeURIComponent(reportTo.value)}`,
)

const exportSummaryCsv = () => {
  const s = periodSummary.value
  if (!s || !import.meta.client) return
  const rows = [
    ['Komponen', 'Jumlah', 'Nominal (Rp)'],
    ['Pendapatan Invoice (Diterima)', s.invoiceCount, s.totalPaid],
    ['Tagihan Invoice (Total)', s.invoiceCount, s.totalBilled],
    ['Pengeluaran Armada', s.vehicleExpenseCount, s.vehicleExpenseTotal],
    ['Gaji Supir (Kotor / Red)', s.driverSalaryCount, s.driverGrossSalaryTotal ?? s.driverSalaryTotal],
    ['Potongan Pinjaman Supir', s.driverLoanCount ?? 0, s.driverLoanTotal ?? 0],
    ['Gaji Supir (Bersih / Setelah Pinjaman)', s.driverSalaryCount, s.driverSalaryTotal],
    ['Total Pengeluaran', s.vehicleExpenseCount + s.driverSalaryCount, s.totalExpense],
    ['Laba Bersih', '', s.profit],
  ]
  const csv = `\uFEFF${rows.map((r) => r.join(',')).join('\r\n')}`
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `laporan-ringkasan-${reportFrom.value}-sd-${reportTo.value}.csv`
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}

const stats = computed(() => data.value?.stats)
const series = computed(() => data.value?.monthlySeries ?? [])
const categories = computed(() => data.value?.expenseByCategory ?? [])

const monthlyRevenuePrimary = computed(() => {
  const p = periodSummary.value
  if (!p) return 0
  return chartMetric.value === 'billed' ? p.totalBilled : p.totalPaid
})
const yearlyRevenuePrimary = computed(() =>
  chartMetric.value === 'billed' ? (stats.value?.yearlyBilled ?? 0) : (stats.value?.yearlyPaid ?? 0),
)
const monthlyProfitDisplay = computed(() => {
  const p = periodSummary.value
  if (!p) return 0
  return monthlyRevenuePrimary.value - p.totalExpense
})
const yearlyProfitDisplay = computed(() =>
  yearlyRevenuePrimary.value - (stats.value?.yearlyExpense ?? 0),
)

const profitMargin = computed(() => {
  if (monthlyRevenuePrimary.value <= 0) return 0
  return Math.round((monthlyProfitDisplay.value / monthlyRevenuePrimary.value) * 100)
})

const cards = computed(() => {
  const s = stats.value
  const p = periodSummary.value
  const tag = reportPeriodTag.value
  const profit = monthlyProfitDisplay.value
  return [
    {
      label: chartMetric.value === 'billed' ? `Tagihan Invoice (${tag})` : `Pendapatan Invoice (${tag})`,
      value: p ? formatRupiah(monthlyRevenuePrimary.value) : '—',
      sub: p
        ? (chartMetric.value === 'billed'
            ? `${p.invoiceCount} invoice · Diterima ${formatRupiah(p.totalPaid)}`
            : `${p.invoiceCount} invoice · Tagihan ${formatRupiah(p.totalBilled)}`)
        : 'Memuat data...',
      icon: ReceiptText,
      to: '/admin/invoice/laporan',
      iconClass: 'bg-brand-soft text-brand',
      valueClass: 'text-ink',
    },
    {
      label: `Pengeluaran (${tag})`,
      value: p ? formatRupiah(p.totalExpense) : '—',
      sub: p
        ? `Armada ${formatRupiah(p.vehicleExpenseTotal)} · Gaji Supir ${formatRupiah(p.driverSalaryTotal)}`
        : 'Memuat data...',
      icon: Wallet,
      to: '/admin/pengeluaran',
      iconClass: 'bg-[#fff1d6] text-[#9a5b00]',
      valueClass: 'text-ink',
    },
    {
      label: `Laba Bersih (${tag})`,
      value: p ? formatRupiah(profit) : '—',
      sub: p
        ? `Margin ${profitMargin.value}% · Tahun ini ${formatRupiah(yearlyProfitDisplay.value)}`
        : 'Memuat data...',
      icon: profit >= 0 ? TrendingUp : TrendingDown,
      to: '/admin/invoice/laporan',
      iconClass: profit >= 0 ? 'bg-[#e8f3e6] text-[#3f6b3a]' : 'bg-[#fdecec] text-[#b42318]',
      valueClass: profit >= 0 ? 'text-[#006b35]' : 'text-[#b42318]',
    },
    {
      label: 'Sisa Piutang Invoice',
      value: s ? formatRupiah(s.outstandingAmount) : '—',
      sub: s ? `${s.unpaidInvoices} belum lunas · ${s.paidInvoices} lunas` : 'Memuat data...',
      icon: Clock,
      to: '/admin/invoice',
      iconClass: 'bg-[#eef2fb] text-[#3f5aa6]',
      valueClass: 'text-ink',
    },
  ]
})

/* ---------------- Grafik Batang SVG (Pendapatan vs Pengeluaran) ---------------- */
const CHART_W = 720
const CHART_H = 260
const PAD = { top: 18, right: 16, bottom: 32, left: 66 }
const INNER_W = CHART_W - PAD.left - PAD.right
const INNER_H = CHART_H - PAD.top - PAD.bottom

const compactRupiah = (val: number) => {
  const abs = Math.abs(val)
  const sign = val < 0 ? '-' : ''
  if (abs >= 1_000_000_000) return `${sign}${(abs / 1_000_000_000).toFixed(1).replace(/\.0$/, '')} M`
  if (abs >= 1_000_000) return `${sign}${(abs / 1_000_000).toFixed(1).replace(/\.0$/, '')} jt`
  if (abs >= 1_000) return `${sign}${Math.round(abs / 1_000)} rb`
  return `${sign}${abs}`
}

const maxBarValue = computed(() => {
  let max = 0
  for (const p of series.value) {
    const rev = chartMetric.value === 'billed' ? p.billed : p.paid
    if (rev > max) max = rev
    if (p.expense > max) max = p.expense
  }
  if (max <= 0) return 1_000_000
  const magnitude = Math.pow(10, Math.floor(Math.log10(max)))
  const norm = max / magnitude
  const nice = norm <= 1 ? 1 : norm <= 2 ? 2 : norm <= 5 ? 5 : 10
  return nice * magnitude
})

const yTicks = computed(() => {
  const max = maxBarValue.value
  return [0, 0.25, 0.5, 0.75, 1].map((ratio) => ({
    value: max * ratio,
    y: PAD.top + INNER_H - ratio * INNER_H,
  }))
})

const barHeight = (value: number) => {
  if (value <= 0 || maxBarValue.value <= 0) return 0
  return Math.max((value / maxBarValue.value) * INNER_H, 2)
}

const slotWidth = computed(() => INNER_W / 12)
const barWidth = computed(() => Math.min(slotWidth.value * 0.32, 18))

const hoveredPoint = computed(() =>
  hoveredMonthIdx.value != null ? series.value[hoveredMonthIdx.value] || null : null,
)

/* ---------------- Grafik Donut SVG (Komposisi Pengeluaran) ---------------- */
const DONUT_COLORS: Record<string, string> = {
  bbm: '#e09100',
  servis: '#d92d20',
  oli: '#946c38',
  ban: '#0f1f16',
  sparepart: '#3f5aa6',
  tol: '#1c6293',
  uang_jalan: '#009444',
  pajak: '#8d3aa3',
  asuransi: '#3f6b3a',
  lainnya: '#75827a',
}

const DONUT_R = 64
const DONUT_C = 2 * Math.PI * DONUT_R

const donutSlices = computed(() => {
  const total = categories.value.reduce((sum, c) => sum + c.total, 0)
  if (total <= 0) return []
  let cumulative = 0
  return categories.value.map((cat) => {
    const pct = cat.total / total
    const len = pct * DONUT_C
    const slice = {
      ...cat,
      percent: Math.round(pct * 100),
      color: DONUT_COLORS[cat.category] || '#75827a',
      dashArray: `${Math.max(len - 2, 1)} ${DONUT_C}`,
      dashOffset: -cumulative * DONUT_C,
    }
    cumulative += pct
    return slice
  })
})

const statusLabel: Record<string, string> = {
  baru: 'Baru',
  diproses: 'Diproses',
  selesai: 'Selesai',
}

const statusClass: Record<string, string> = {
  baru: 'bg-brand-soft text-brand-dark',
  diproses: 'bg-[#eef2fb] text-[#3f5aa6]',
  selesai: 'bg-[#e8f3e6] text-[#3f6b3a]',
}

const docStatusClass: Record<string, string> = {
  draft: 'bg-black/[0.06] text-ink-soft',
  terkirim: 'bg-[#eef2fb] text-[#3f5aa6]',
  disetujui: 'bg-[#e8f3e6] text-[#3f6b3a]',
  ditolak: 'bg-[#fdecec] text-[#b42318]',
  belum_bayar: 'bg-brand-soft text-brand-dark',
  sebagian: 'bg-[#fff1d6] text-[#9a5b00]',
  lunas: 'bg-[#e8f3e6] text-[#3f6b3a]',
  batal: 'bg-black/[0.06] text-ink-soft',
}

const quickLinks = [
  { label: 'Laporan invoice PDF', hint: 'Filter bulanan & tahunan', to: '/admin/invoice/laporan', icon: FileBarChart2 },
  { label: 'Buat invoice baru', hint: 'Tagihan & status pembayaran', to: '/admin/invoice/baru', icon: ReceiptText },
  { label: 'Catat pengeluaran', hint: 'BBM, servis, oli, uang jalan', to: '/admin/pengeluaran', icon: Wallet },
  { label: 'Kelola armada', hint: 'Daftar truk & nomor polisi', to: '/admin/kendaraan', icon: Truck },
  { label: 'Buat surat penawaran', hint: 'Penawaran harga pelanggan', to: '/admin/penawaran/baru', icon: FileText },
  { label: 'Data pelanggan', hint: 'Direktori klien tersimpan', to: '/admin/pelanggan', icon: Users },
]
</script>

<template>
  <div>
    <AdminPageHeader
      eyebrow="Ringkasan Keuangan"
      title="Dashboard"
      :description="`Halo ${user?.name || 'Administrator'}, pantau pendapatan invoice, pengeluaran armada, dan laba bersih operasional.`"
    >
      <template #actions>
        <select
          v-model="selectedYear"
          aria-label="Pilih tahun laporan"
          class="admin-input !h-11 !w-auto !rounded-full !pl-4 !pr-9 text-[13px] font-bold"
        >
          <option v-for="y in (data?.availableYears ?? [selectedYear])" :key="y" :value="y">
            Tahun {{ y }}
          </option>
        </select>
        <button type="button" class="admin-btn admin-btn--soft" :disabled="pending || periodReportPending" @click="refreshAll">
          <RefreshCw class="h-4 w-4" :class="pending ? 'animate-spin' : ''" :stroke-width="2.2" />
          <span>Muat ulang</span>
        </button>
        <NuxtLink to="/admin/pengeluaran" class="admin-btn admin-btn--brand">
          <Wallet class="h-4 w-4" :stroke-width="2.2" />
          <span>Catat Pengeluaran</span>
        </NuxtLink>
      </template>
    </AdminPageHeader>

    <!-- Error -->
    <div v-if="error && !data" class="admin-card flex flex-col items-start gap-3 p-6 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <p class="text-sm font-extrabold text-ink">Gagal memuat ringkasan dari TiDB.</p>
        <p class="mt-1 text-[13px] text-ink-soft">{{ getApiErrorMessage(error, 'Periksa koneksi database lalu coba lagi.') }}</p>
      </div>
      <button type="button" class="admin-btn admin-btn--soft admin-btn--sm" @click="refresh()">Coba lagi</button>
    </div>

    <template v-else>
      <!-- KPI Cards -->
      <div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <NuxtLink
          v-for="card in cards"
          :key="card.label"
          :to="card.to"
          class="admin-card group flex flex-col p-5 transition-all duration-300 hover:-translate-y-1 hover:border-brand/25 hover:shadow-[0_26px_55px_-34px_rgba(0,55,28,0.4)]"
        >
          <div class="flex items-start justify-between">
            <span class="flex h-11 w-11 items-center justify-center rounded-2xl" :class="card.iconClass">
              <component :is="card.icon" class="h-5 w-5" :stroke-width="2.1" />
            </span>
            <ArrowUpRight
              class="h-4 w-4 text-ink-mute transition-all duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-brand"
              :stroke-width="2.4"
            />
          </div>
          <p v-if="pending && !data" class="mt-5 h-8 w-36 animate-pulse rounded-xl bg-cream" />
          <p v-else class="mt-5 font-display text-[24px] font-extrabold leading-tight tracking-[-0.035em]" :class="card.valueClass">
            {{ card.value }}
          </p>
          <p class="mt-2 font-display text-[13.5px] font-extrabold tracking-[-0.015em] text-ink">{{ card.label }}</p>
          <p class="mt-1 text-[12px] leading-relaxed text-ink-soft">{{ card.sub }}</p>
        </NuxtLink>
      </div>

      <!-- Laporan Ringkasan (Filter Mingguan / Tanggal Kustom) -->
      <section class="admin-card mt-5 p-5 sm:p-6">
        <div class="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p class="text-[10.5px] font-extrabold uppercase tracking-[0.18em] text-brand">Laporan Ringkasan</p>
            <h2 class="mt-1 font-display text-[19px] font-extrabold tracking-[-0.03em] text-ink">
              Rekap Pendapatan, Pengeluaran &amp; Gaji Supir
            </h2>
            <p class="mt-0.5 text-[12.5px] text-ink-soft">
              Periode: <strong>{{ periodReportData?.period?.label || `${reportFrom} – ${reportTo}` }}</strong>
            </p>
          </div>
          <div class="flex flex-wrap items-center gap-2">
            <button
              type="button"
              class="admin-btn admin-btn--soft admin-btn--sm"
              :disabled="!periodSummary"
              @click="exportSummaryCsv"
            >
              <Download class="h-3.5 w-3.5" :stroke-width="2.2" />
              <span>Export CSV</span>
            </button>
            <NuxtLink
              :to="summaryPrintUrl"
              target="_blank"
              class="admin-btn admin-btn--brand admin-btn--sm"
            >
              <Printer class="h-3.5 w-3.5" :stroke-width="2.2" />
              <span>Cetak / PDF</span>
            </NuxtLink>
          </div>
        </div>

        <div class="mt-4 flex flex-wrap items-center gap-2 border-t border-black/[0.06] pt-4">
          <div class="inline-flex rounded-full border border-black/[0.08] bg-cream p-1">
            <button
              type="button"
              class="rounded-full px-3 py-1.5 text-[11.5px] font-extrabold transition"
              :class="reportPreset === 'week' ? 'bg-ink text-white' : 'text-ink-soft hover:text-ink'"
              @click="setReportPreset('week')"
            >
              Minggu Ini
            </button>
            <button
              type="button"
              class="rounded-full px-3 py-1.5 text-[11.5px] font-extrabold transition"
              :class="reportPreset === '30_days' ? 'bg-ink text-white' : 'text-ink-soft hover:text-ink'"
              @click="setReportPreset('30_days')"
            >
              30 Hari
            </button>
            <button
              type="button"
              class="rounded-full px-3 py-1.5 text-[11.5px] font-extrabold transition"
              :class="reportPreset === 'month' ? 'bg-ink text-white' : 'text-ink-soft hover:text-ink'"
              @click="setReportPreset('month')"
            >
              Bulan Ini
            </button>
          </div>

          <div class="flex flex-wrap items-center gap-2 text-[12px]">
            <span class="font-bold text-ink-soft">Pilih tanggal:</span>
            <input
              v-model="reportFrom"
              type="date"
              class="admin-input !h-9 !w-auto px-3 text-[12.5px]"
              @change="reportPreset = 'custom'"
            />
            <span class="text-ink-soft">s/d</span>
            <input
              v-model="reportTo"
              type="date"
              class="admin-input !h-9 !w-auto px-3 text-[12.5px]"
              @change="reportPreset = 'custom'"
            />
          </div>
        </div>

        <div class="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <div class="rounded-2xl border border-black/[0.06] bg-[#f8faf8] p-3.5">
            <p class="text-[10.5px] font-extrabold uppercase tracking-[0.12em] text-ink-soft">Pendapatan Diterima</p>
            <p class="mt-1.5 font-display text-[17px] font-extrabold text-ink">
              {{ periodReportPending && !periodSummary ? '…' : formatRupiah(periodSummary?.totalPaid ?? 0) }}
            </p>
            <p class="mt-0.5 text-[11px] text-ink-soft">{{ periodSummary?.invoiceCount ?? 0 }} invoice</p>
          </div>

          <div class="rounded-2xl border border-black/[0.06] bg-[#f8faf8] p-3.5">
            <p class="text-[10.5px] font-extrabold uppercase tracking-[0.12em] text-ink-soft">Pengeluaran Armada</p>
            <p class="mt-1.5 font-display text-[17px] font-extrabold text-ink">
              {{ periodReportPending && !periodSummary ? '…' : formatRupiah(periodSummary?.vehicleExpenseTotal ?? 0) }}
            </p>
            <p class="mt-0.5 text-[11px] text-ink-soft">{{ periodSummary?.vehicleExpenseCount ?? 0 }} transaksi</p>
          </div>

          <div class="rounded-2xl border border-black/[0.06] bg-[#f8faf8] p-3.5">
            <p class="text-[10.5px] font-extrabold uppercase tracking-[0.12em] text-ink-soft">Gaji Supir</p>
            <p class="mt-1.5 font-display text-[17px] font-extrabold text-ink">
              {{ periodReportPending && !periodSummary ? '…' : formatRupiah(periodSummary?.driverSalaryTotal ?? 0) }}
            </p>
            <p class="mt-0.5 text-[11px] text-ink-soft">
              <template v-if="(periodSummary?.driverLoanTotal ?? 0) > 0">
                Potong pinjaman {{ formatRupiah(periodSummary?.driverLoanTotal ?? 0) }}
              </template>
              <template v-else>{{ periodSummary?.loadCount ?? 0 }} muatan</template>
            </p>
          </div>

          <div class="rounded-2xl border border-[#f5d89e] bg-[#fff9ec] p-3.5">
            <p class="text-[10.5px] font-extrabold uppercase tracking-[0.12em] text-[#9a5b00]">Total Pengeluaran</p>
            <p class="mt-1.5 font-display text-[17px] font-extrabold text-[#9a5b00]">
              {{ periodReportPending && !periodSummary ? '…' : formatRupiah(periodSummary?.totalExpense ?? 0) }}
            </p>
            <p class="mt-0.5 text-[11px] text-[#9a5b00]/80">Armada + Gaji Supir</p>
          </div>

          <div
            class="rounded-2xl border p-3.5"
            :class="(periodSummary?.profit ?? 0) >= 0 ? 'border-brand/25 bg-brand-soft/50' : 'border-red-200 bg-red-50'"
          >
            <p
              class="text-[10.5px] font-extrabold uppercase tracking-[0.12em]"
              :class="(periodSummary?.profit ?? 0) >= 0 ? 'text-brand-dark' : 'text-[#b42318]'"
            >
              Laba Bersih
            </p>
            <p
              class="mt-1.5 font-display text-[17px] font-extrabold"
              :class="(periodSummary?.profit ?? 0) >= 0 ? 'text-brand-dark' : 'text-[#b42318]'"
            >
              {{ periodReportPending && !periodSummary ? '…' : formatRupiah(periodSummary?.profit ?? 0) }}
            </p>
            <p class="mt-0.5 text-[11px] text-ink-soft">Diterima − Total keluar</p>
          </div>
        </div>
      </section>

      <!-- Summary Report Charts -->
      <div class="mt-5 grid gap-5 xl:grid-cols-[1.5fr_0.9fr]">
        <!-- Bar Chart: Pendapatan vs Pengeluaran -->
        <section class="admin-card flex flex-col p-5 sm:p-6">
          <div class="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 class="font-display text-[19px] font-extrabold tracking-[-0.03em] text-ink">
                Pendapatan vs Pengeluaran ({{ selectedYear }})
              </h2>
              <p class="mt-0.5 text-[12.5px] text-ink-soft">
                Perbandingan arus masuk invoice dan biaya operasional armada per bulan.
              </p>
            </div>
            <div class="inline-flex rounded-full border border-black/[0.08] bg-cream p-1">
              <button
                type="button"
                class="rounded-full px-3 py-1 text-[11.5px] font-extrabold transition"
                :class="chartMetric === 'paid' ? 'bg-ink text-white' : 'text-ink-soft hover:text-ink'"
                @click="chartMetric = 'paid'"
              >
                Dibayar
              </button>
              <button
                type="button"
                class="rounded-full px-3 py-1 text-[11.5px] font-extrabold transition"
                :class="chartMetric === 'billed' ? 'bg-ink text-white' : 'text-ink-soft hover:text-ink'"
                @click="chartMetric = 'billed'"
              >
                Tagihan
              </button>
            </div>
          </div>

          <!-- Legend + Tooltip Info Bar (tinggi tetap agar grafik tidak bergeser saat hover) -->
          <div class="mt-4 flex flex-col gap-2 text-[12px]">
            <div class="flex items-center gap-4 font-bold text-ink-soft">
              <span class="inline-flex items-center gap-1.5">
                <span class="h-2.5 w-2.5 rounded-sm bg-brand" />
                {{ chartMetric === 'billed' ? 'Tagihan Invoice' : 'Pendapatan Dibayar' }}
              </span>
              <span class="inline-flex items-center gap-1.5">
                <span class="h-2.5 w-2.5 rounded-sm bg-[#e09100]" />
                Pengeluaran
              </span>
            </div>
            <div class="flex h-9 items-center overflow-x-auto rounded-xl bg-cream px-3 text-[11.5px] font-bold whitespace-nowrap no-scrollbar">
              <div v-if="hoveredPoint" class="flex items-center gap-3">
                <span class="text-ink">{{ hoveredPoint.label }}</span>
                <span class="text-brand-dark">Masuk: {{ formatRupiah(chartMetric === 'billed' ? hoveredPoint.billed : hoveredPoint.paid) }}</span>
                <span class="text-[#9a5b00]">Keluar: {{ formatRupiah(hoveredPoint.expense) }}</span>
                <span :class="(chartMetric === 'billed' ? hoveredPoint.profitBilled : hoveredPoint.profit) >= 0 ? 'text-[#006b35]' : 'text-[#b42318]'">
                  Laba: {{ formatRupiah(chartMetric === 'billed' ? hoveredPoint.profitBilled : hoveredPoint.profit) }}
                </span>
              </div>
              <span v-else class="font-medium text-ink-mute">
                Arahkan kursor ke bulan pada grafik untuk melihat rincian angka
              </span>
            </div>
          </div>

          <!-- Responsive SVG Bar Chart -->
          <div class="mt-3 w-full overflow-x-auto">
            <svg
              :viewBox="`0 0 ${CHART_W} ${CHART_H}`"
              class="h-auto w-full min-w-[540px]"
              role="img"
              :aria-label="`Grafik pendapatan dan pengeluaran tahun ${selectedYear}`"
              @mouseleave="hoveredMonthIdx = null"
            >
              <!-- Gridlines & Y labels -->
              <g v-for="tick in yTicks" :key="tick.value">
                <line
                  :x1="PAD.left"
                  :x2="CHART_W - PAD.right"
                  :y1="tick.y"
                  :y2="tick.y"
                  stroke="#e5ece6"
                  :stroke-dasharray="tick.value === 0 ? 'none' : '4 4'"
                  stroke-width="1"
                />
                <text
                  :x="PAD.left - 8"
                  :y="tick.y + 4"
                  text-anchor="end"
                  font-size="10.5"
                  font-weight="600"
                  fill="#75827a"
                >
                  {{ tick.value === 0 ? '0' : compactRupiah(tick.value) }}
                </text>
              </g>

              <!-- Bars per month -->
              <g
                v-for="(point, idx) in series"
                :key="point.month"
              >
                <!-- Hover column bg -->
                <rect
                  :x="PAD.left + idx * slotWidth"
                  :y="PAD.top"
                  :width="slotWidth"
                  :height="INNER_H"
                  rx="8"
                  pointer-events="none"
                  :fill="hoveredMonthIdx === idx ? 'rgba(0,148,68,0.08)' : 'transparent'"
                />

                <!-- Revenue bar -->
                <rect
                  :x="PAD.left + idx * slotWidth + slotWidth / 2 - barWidth - 2"
                  :y="PAD.top + INNER_H - barHeight(chartMetric === 'billed' ? point.billed : point.paid)"
                  :width="barWidth"
                  :height="barHeight(chartMetric === 'billed' ? point.billed : point.paid)"
                  rx="4"
                  fill="#009444"
                  pointer-events="none"
                  class="transition-opacity duration-150"
                  :opacity="hoveredMonthIdx === null || hoveredMonthIdx === idx ? 1 : 0.4"
                />

                <!-- Expense bar -->
                <rect
                  :x="PAD.left + idx * slotWidth + slotWidth / 2 + 2"
                  :y="PAD.top + INNER_H - barHeight(point.expense)"
                  :width="barWidth"
                  :height="barHeight(point.expense)"
                  rx="4"
                  fill="#e09100"
                  pointer-events="none"
                  class="transition-opacity duration-150"
                  :opacity="hoveredMonthIdx === null || hoveredMonthIdx === idx ? 1 : 0.4"
                />

                <!-- X label -->
                <text
                  :x="PAD.left + idx * slotWidth + slotWidth / 2"
                  :y="CHART_H - 10"
                  text-anchor="middle"
                  font-size="11"
                  pointer-events="none"
                  :font-weight="hoveredMonthIdx === idx ? '800' : '600'"
                  :fill="hoveredMonthIdx === idx ? '#0f1f16' : '#75827a'"
                >
                  {{ point.shortLabel }}
                </text>

                <!-- Area hit-target penuh satu kolom bulan agar hover stabil -->
                <rect
                  :x="PAD.left + idx * slotWidth"
                  :y="PAD.top"
                  :width="slotWidth"
                  :height="INNER_H + 24"
                  fill="transparent"
                  class="cursor-pointer"
                  @mouseenter="hoveredMonthIdx = idx"
                />
              </g>
            </svg>
          </div>

          <!-- Yearly summary strip -->
          <div class="mt-4 grid grid-cols-3 gap-3 border-t border-black/[0.06] pt-4 text-center sm:text-left">
            <div>
              <p class="text-[10px] font-extrabold uppercase tracking-[0.14em] text-ink-mute">
                {{ chartMetric === 'billed' ? `Tagihan ${selectedYear}` : `Diterima ${selectedYear}` }}
              </p>
              <p class="mt-1 font-display text-[15px] font-extrabold text-brand-dark">
                {{ formatRupiah(yearlyRevenuePrimary) }}
              </p>
            </div>
            <div>
              <p class="text-[10px] font-extrabold uppercase tracking-[0.14em] text-ink-mute">Pengeluaran {{ selectedYear }}</p>
              <p class="mt-1 font-display text-[15px] font-extrabold text-[#9a5b00]">
                {{ formatRupiah(stats?.yearlyExpense ?? 0) }}
              </p>
            </div>
            <div>
              <p class="text-[10px] font-extrabold uppercase tracking-[0.14em] text-ink-mute">Laba Bersih {{ selectedYear }}</p>
              <p
                class="mt-1 font-display text-[15px] font-extrabold"
                :class="yearlyProfitDisplay >= 0 ? 'text-[#006b35]' : 'text-[#b42318]'"
              >
                {{ formatRupiah(yearlyProfitDisplay) }}
              </p>
            </div>
          </div>
        </section>

        <!-- Donut Chart: Komposisi Pengeluaran -->
        <section class="admin-card flex flex-col p-5 sm:p-6">
          <div>
            <h2 class="font-display text-[19px] font-extrabold tracking-[-0.03em] text-ink">
              Komposisi Pengeluaran
            </h2>
            <p class="mt-0.5 text-[12.5px] text-ink-soft">
              Distribusi biaya armada per kategori tahun {{ selectedYear }}.
            </p>
          </div>

          <div v-if="!donutSlices.length" class="flex flex-1 flex-col items-center justify-center py-10 text-center">
            <span class="flex h-14 w-14 items-center justify-center rounded-2xl bg-cream text-ink-mute">
              <Wallet class="h-6 w-6" :stroke-width="2" />
            </span>
            <p class="mt-3 text-[13.5px] font-bold text-ink">Belum ada pengeluaran tahun {{ selectedYear }}</p>
            <NuxtLink to="/admin/pengeluaran" class="admin-btn admin-btn--soft admin-btn--sm mt-3">
              Catat sekarang
            </NuxtLink>
          </div>

          <template v-else>
            <div class="relative mx-auto my-4 h-[180px] w-[180px]">
              <svg viewBox="0 0 160 160" class="h-full w-full -rotate-90" role="img" aria-label="Diagram donat kategori pengeluaran">
                <circle cx="80" cy="80" :r="DONUT_R" fill="none" stroke="#eef3ee" stroke-width="20" />
                <circle
                  v-for="slice in donutSlices"
                  :key="slice.category"
                  cx="80"
                  cy="80"
                  :r="DONUT_R"
                  fill="none"
                  :stroke="slice.color"
                  stroke-width="22"
                  :stroke-dasharray="slice.dashArray"
                  :stroke-dashoffset="slice.dashOffset"
                  stroke-linecap="butt"
                  class="cursor-pointer transition-opacity duration-150"
                  :opacity="hoveredCat === null || hoveredCat === slice.category ? 1 : 0.35"
                  @mouseenter="hoveredCat = slice.category"
                  @mouseleave="hoveredCat = null"
                />
              </svg>
              <div class="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                <p class="text-[9.5px] font-extrabold uppercase tracking-[0.14em] text-ink-mute">Total</p>
                <p class="mt-0.5 font-display text-[15px] font-extrabold text-ink">
                  {{ compactRupiah(stats?.yearlyExpense ?? 0) }}
                </p>
              </div>
            </div>

            <ul class="mt-auto space-y-2">
              <li
                v-for="slice in donutSlices.slice(0, 5)"
                :key="slice.category"
                class="flex items-center justify-between gap-2 rounded-xl px-2.5 py-1.5 text-[12.5px] transition"
                :class="hoveredCat === slice.category ? 'bg-cream' : ''"
                @mouseenter="hoveredCat = slice.category"
                @mouseleave="hoveredCat = null"
              >
                <span class="inline-flex min-w-0 items-center gap-2 font-bold text-ink">
                  <span class="h-2.5 w-2.5 shrink-0 rounded-full" :style="{ backgroundColor: slice.color }" />
                  <span class="truncate">{{ slice.label }}</span>
                </span>
                <span class="shrink-0 font-semibold text-ink-soft">
                  {{ formatRupiah(slice.total) }} <span class="text-ink-mute">({{ slice.percent }}%)</span>
                </span>
              </li>
            </ul>
            <NuxtLink
              to="/admin/pengeluaran"
              class="mt-4 inline-flex items-center gap-1.5 text-[12.5px] font-extrabold text-brand hover:text-ink"
            >
              <span>Lihat semua pengeluaran</span>
              <ArrowUpRight class="h-4 w-4" :stroke-width="2.4" />
            </NuxtLink>
          </template>
        </section>
      </div>

      <!-- Recent Activity & Quick Links -->
      <div class="mt-5 grid gap-5 lg:grid-cols-2">
        <!-- Dokumen Terbaru -->
        <section class="admin-card flex flex-col overflow-hidden">
          <div class="flex items-center justify-between gap-4 border-b border-black/[0.06] px-6 py-4">
            <div>
              <h2 class="font-display text-[18px] font-extrabold tracking-[-0.03em] text-ink">Dokumen terbaru</h2>
              <p class="mt-0.5 text-[12px] text-ink-soft">Invoice &amp; penawaran terakhir dibuat.</p>
            </div>
            <NuxtLink to="/admin/invoice/laporan" class="admin-badge shrink-0 bg-brand-soft text-brand-dark hover:bg-brand hover:text-white">
              Laporan PDF
            </NuxtLink>
          </div>
          <div v-if="!data?.recentDocuments?.length" class="px-6 py-10 text-center">
            <p class="text-[13px] font-semibold text-ink-soft">Belum ada penawaran atau invoice.</p>
            <div class="mt-3 flex flex-wrap justify-center gap-2">
              <NuxtLink to="/admin/invoice/baru" class="admin-btn admin-btn--brand admin-btn--sm">Buat Invoice</NuxtLink>
              <NuxtLink to="/admin/penawaran/baru" class="admin-btn admin-btn--soft admin-btn--sm">Buat Penawaran</NuxtLink>
            </div>
          </div>
          <ul v-else class="divide-y divide-black/[0.05]">
            <li v-for="item in data.recentDocuments" :key="item.id">
              <NuxtLink
                :to="item.type === 'invoice' ? `/admin/invoice/${item.id}` : `/admin/penawaran/${item.id}`"
                class="flex items-center gap-3.5 px-6 py-3.5 transition-colors hover:bg-[#f7faf7]"
              >
                <span
                  class="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
                  :class="item.type === 'invoice' ? 'bg-ink text-brand' : 'bg-brand-soft text-brand'"
                >
                  <component :is="item.type === 'invoice' ? ReceiptText : FileText" class="h-4 w-4" :stroke-width="2" />
                </span>
                <div class="min-w-0 flex-1">
                  <div class="flex flex-wrap items-center gap-1.5">
                    <p class="truncate text-[13px] font-extrabold text-ink">{{ item.number }}</p>
                    <span class="admin-badge" :class="docStatusClass[item.status] || 'bg-cream text-ink-soft'">
                      {{ DOCUMENT_STATUS_LABELS[item.status as DocumentStatus] || item.status }}
                    </span>
                  </div>
                  <p class="truncate text-[12px] text-ink-soft">{{ item.customerName }}</p>
                </div>
                <p class="shrink-0 font-display text-[14px] font-extrabold text-ink">{{ formatRupiah(item.total) }}</p>
              </NuxtLink>
            </li>
          </ul>
        </section>

        <!-- Pengeluaran Terbaru -->
        <section class="admin-card flex flex-col overflow-hidden">
          <div class="flex items-center justify-between gap-4 border-b border-black/[0.06] px-6 py-4">
            <div>
              <h2 class="font-display text-[18px] font-extrabold tracking-[-0.03em] text-ink">Pengeluaran terbaru</h2>
              <p class="mt-0.5 text-[12px] text-ink-soft">Biaya armada terakhir yang dicatat.</p>
            </div>
            <NuxtLink to="/admin/pengeluaran" class="admin-badge shrink-0 bg-[#fff1d6] text-[#9a5b00]">
              Kelola
            </NuxtLink>
          </div>
          <div v-if="!data?.recentExpenses?.length" class="flex flex-1 flex-col items-center justify-center px-6 py-10 text-center">
            <p class="text-[13px] font-semibold text-ink-soft">Belum ada pengeluaran kendaraan tercatat.</p>
            <NuxtLink to="/admin/pengeluaran" class="admin-btn admin-btn--brand admin-btn--sm mt-3">
              Catat Pengeluaran
            </NuxtLink>
          </div>
          <ul v-else class="divide-y divide-black/[0.05]">
            <li v-for="exp in data.recentExpenses" :key="exp.id" class="flex items-center gap-3.5 px-6 py-3.5 transition-colors hover:bg-[#f7faf7]">
              <span class="inline-flex shrink-0 rounded-lg bg-ink px-2 py-1 font-display text-[11px] font-extrabold tracking-[0.04em] text-white">
                {{ exp.vehiclePlateNumber }}
              </span>
              <div class="min-w-0 flex-1">
                <div class="flex flex-wrap items-center gap-1.5">
                  <p class="truncate text-[13px] font-bold text-ink">{{ exp.description || exp.categoryLabel }}</p>
                  <span class="admin-badge" :class="EXPENSE_CATEGORY_BADGE_CLASSES[exp.category] || 'bg-cream text-ink-soft'">
                    {{ exp.categoryLabel }}
                  </span>
                </div>
                <p class="text-[11.5px] text-ink-mute">{{ formatDateId(exp.expenseDate) }} · {{ exp.vehicleName }}</p>
              </div>
              <p class="shrink-0 font-display text-[14px] font-extrabold text-[#9a5b00]">{{ formatRupiah(exp.amount) }}</p>
            </li>
          </ul>
        </section>
      </div>

      <!-- Pesan Masuk Terbaru & Akses Cepat -->
      <div class="mt-5 grid gap-5 lg:grid-cols-[1.2fr_0.8fr]">
        <section class="admin-card flex flex-col overflow-hidden">
          <div class="flex items-center justify-between gap-4 border-b border-black/[0.06] px-6 py-4">
            <div>
              <h2 class="font-display text-[18px] font-extrabold tracking-[-0.03em] text-ink">Pesan masuk terbaru</h2>
              <p class="mt-0.5 text-[12px] text-ink-soft">Permintaan penawaran dari formulir situs.</p>
            </div>
            <span class="admin-badge shrink-0 bg-brand-soft text-brand-dark">
              {{ data?.stats.newInquiries ?? 0 }} baru
            </span>
          </div>
          <div v-if="!data?.recentInquiries?.length" class="px-6 py-10 text-center">
            <span class="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-soft text-brand">
              <MessageSquareText class="h-5 w-5" :stroke-width="2" />
            </span>
            <p class="mt-3 text-[13px] font-semibold text-ink-soft">Belum ada pesan masuk.</p>
          </div>
          <ul v-else class="divide-y divide-black/[0.05]">
            <li v-for="item in data.recentInquiries" :key="item.id">
              <NuxtLink
                :to="{ path: '/admin/pesan', query: { id: item.id } }"
                class="flex items-start gap-3.5 px-6 py-3.5 transition-colors hover:bg-[#f7faf7]"
              >
                <span class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-soft text-[12px] font-extrabold text-brand-dark">
                  {{ (item.name || '?').trim().charAt(0).toUpperCase() }}
                </span>
                <div class="min-w-0 flex-1">
                  <div class="flex flex-wrap items-center gap-2">
                    <p class="truncate text-[13.5px] font-extrabold text-ink">{{ item.name }}</p>
                    <span class="admin-badge" :class="statusClass[item.status] || 'bg-cream text-ink-soft'">
                      {{ statusLabel[item.status] || item.status }}
                    </span>
                  </div>
                  <p class="mt-0.5 truncate text-[12px] text-ink-soft">
                    {{ item.origin || 'Asal belum diisi' }} → {{ item.destination || 'Tujuan belum diisi' }}
                  </p>
                </div>
                <span class="shrink-0 text-[11px] font-medium text-ink-mute">{{ formatDateTime(item.createdAt) }}</span>
              </NuxtLink>
            </li>
          </ul>
        </section>

        <section class="admin-card p-5 sm:p-6">
          <h2 class="font-display text-[18px] font-extrabold tracking-[-0.03em] text-ink">Akses cepat</h2>
          <div class="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-1">
            <NuxtLink
              v-for="link in quickLinks"
              :key="link.to"
              :to="link.to"
              class="group flex items-center gap-3 rounded-2xl border border-black/[0.05] bg-[#f7faf7] px-3.5 py-2.5 transition-all duration-200 hover:border-brand/25 hover:bg-white"
            >
              <span class="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white text-ink shadow-sm transition-colors group-hover:bg-brand group-hover:text-white">
                <component :is="link.icon" class="h-4 w-4" :stroke-width="2.2" />
              </span>
              <span class="min-w-0 flex-1">
                <span class="block text-[12.5px] font-extrabold text-ink">{{ link.label }}</span>
                <span class="block text-[11px] text-ink-mute">{{ link.hint }}</span>
              </span>
              <ArrowUpRight class="h-4 w-4 shrink-0 text-ink-mute transition group-hover:text-brand" :stroke-width="2.4" />
            </NuxtLink>
          </div>
        </section>
      </div>
    </template>
  </div>
</template>
