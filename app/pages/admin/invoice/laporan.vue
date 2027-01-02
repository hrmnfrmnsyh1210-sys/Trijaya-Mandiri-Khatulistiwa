<script setup lang="ts">
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Clock,
  Download,
  FileBarChart2,
  Printer,
  RefreshCw,
  Search,
  Wallet,
} from 'lucide-vue-next'
import type { SiteSettings } from '#shared/content'
import {
  DOCUMENT_STATUS_LABELS,
  formatDateId,
  formatRupiah,
  INVOICE_STATUSES,
  type InvoiceStatus,
} from '#shared/documents'
import { currentMonthIso } from '#shared/expenses'

useHead({ title: 'Laporan Invoice · Admin Trijaya Mandiri' })
definePageMeta({ layout: 'admin', middleware: 'auth' })

interface ReportItem {
  id: number
  number: string
  docDate: string
  status: InvoiceStatus
  customerName: string
  customerAttn: string
  subtotal: number
  discount: number
  taxPercent: number
  taxAmount: number
  total: number
  paidAmount: number
  outstanding: number
  itemCount: number
}

interface ReportResponse {
  period: {
    mode: 'month' | '30_days' | 'year'
    month: string
    year: string
    label: string
  }
  availableYears: string[]
  settings: SiteSettings
  summary: {
    totalCount: number
    activeCount: number
    cancelledCount: number
    totalBilled: number
    totalPaid: number
    totalOutstanding: number
    byStatus: Array<{ status: InvoiceStatus; label: string; count: number; total: number }>
  }
  monthlyBreakdown: Array<{
    month: string
    label: string
    count: number
    totalBilled: number
    totalPaid: number
    totalOutstanding: number
  }>
  items: ReportItem[]
}

const route = useRoute()
const toast = useAdminToast()

const now = new Date()
const initialMode = typeof route.query.mode === 'string' ? route.query.mode : 'month'
const mode = ref<'month' | '30_days' | 'year'>(
  initialMode === 'year' || initialMode === '30_days'
    ? initialMode
    : 'month',
)
const month = ref(
  typeof route.query.month === 'string' && /^\d{4}-\d{2}$/.test(route.query.month)
    ? route.query.month
    : currentMonthIso(now),
)
const year = ref(
  typeof route.query.year === 'string' && /^\d{4}$/.test(route.query.year)
    ? route.query.year
    : String(now.getFullYear()),
)
const statusFilter = ref(typeof route.query.status === 'string' ? route.query.status : '')
const search = ref(typeof route.query.search === 'string' ? route.query.search : '')

const queryParams = computed(() => {
  const params: Record<string, string> = {
    mode: mode.value,
    month: month.value,
    year: year.value,
  }
  if (statusFilter.value) params.status = statusFilter.value
  if (search.value.trim()) params.search = search.value.trim()
  return params
})

const { data, pending, error, refresh } = await useFetch<ReportResponse>('/api/admin/invoices/report', {
  key: 'admin-invoice-report',
  query: queryParams,
})

const report = computed(() => data.value ?? null)
const items = computed(() => report.value?.items ?? [])
const {
  page: currentPage,
  perPage,
  totalItems,
  paginatedItems,
  startIndex,
} = useAdminPagination(items, 10)
const summary = computed(() => report.value?.summary ?? {
  totalCount: 0,
  activeCount: 0,
  cancelledCount: 0,
  totalBilled: 0,
  totalPaid: 0,
  totalOutstanding: 0,
  byStatus: [],
})

const statusClass: Record<string, string> = {
  belum_bayar: 'bg-brand-soft text-brand-dark',
  sebagian: 'bg-[#fff1d6] text-[#9a5b00]',
  lunas: 'bg-[#e8f3e6] text-[#3f6b3a]',
  batal: 'bg-black/[0.06] text-ink-soft',
}

const printUrl = computed(() => {
  const params = new URLSearchParams(queryParams.value)
  return `/admin/cetak/laporan-invoice?${params.toString()}`
})

const collectionRate = computed(() => {
  if (!summary.value.totalBilled || summary.value.totalBilled <= 0) return 0
  return Math.round((summary.value.totalPaid / summary.value.totalBilled) * 100)
})

const jumpToMonth = (targetMonth: string) => {
  mode.value = 'month'
  month.value = targetMonth
}

const escapeCsv = (value: string | number | null | undefined) => {
  const str = value == null ? '' : String(value)
  return /[",\r\n]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str
}

const exportCsv = () => {
  if (!items.value.length) {
    toast.error('Tidak ada data invoice untuk diekspor.')
    return
  }
  const headers = [
    'No',
    'Tanggal',
    'No. Invoice',
    'Pelanggan',
    'Status',
    'Subtotal',
    'Diskon',
    'PPN',
    'Total Tagihan',
    'Sudah Dibayar',
    'Sisa Tagihan',
  ]
  const rows = items.value.map((item, idx) => [
    idx + 1,
    item.docDate,
    item.number,
    [item.customerName, item.customerAttn].filter(Boolean).join(' '),
    DOCUMENT_STATUS_LABELS[item.status] || item.status,
    item.subtotal,
    item.discount,
    item.taxAmount,
    item.total,
    item.paidAmount,
    item.outstanding,
  ])
  const csv = `\uFEFF${[headers, ...rows].map((row) => row.map(escapeCsv).join(',')).join('\r\n')}`
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  const suffix = mode.value === 'year'
    ? year.value
    : mode.value === '30_days'
      ? '30-hari'
      : month.value
  link.href = url
  link.download = `laporan-invoice-${suffix}.csv`
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}
</script>

<template>
  <div>
    <AdminPageHeader
      eyebrow="Dokumen & Laporan"
      title="Laporan Invoice"
      description="Rekap tagihan invoice per bulan, 30 hari terakhir, atau per tahun — siap dicetak dan disimpan sebagai PDF dengan kop surat resmi."
    >
      <template #actions>
        <NuxtLink to="/admin/invoice" class="admin-btn admin-btn--soft">
          <ArrowLeft class="h-4 w-4" :stroke-width="2.2" />
          <span>Daftar Invoice</span>
        </NuxtLink>
        <button type="button" class="admin-btn admin-btn--soft" :disabled="!items.length" @click="exportCsv">
          <Download class="h-4 w-4" :stroke-width="2.2" />
          <span>Export CSV</span>
        </button>
        <NuxtLink :to="printUrl" class="admin-btn admin-btn--brand">
          <Printer class="h-4 w-4" :stroke-width="2.2" />
          <span>Cetak / Simpan PDF</span>
        </NuxtLink>
      </template>
    </AdminPageHeader>

    <!-- Filter periode -->
    <section class="admin-card mb-5 p-4 sm:p-5">
      <div class="grid gap-3 md:grid-cols-2 xl:grid-cols-[auto_190px_200px_1fr_auto]">
        <div>
          <span class="admin-label">Periode</span>
          <div class="inline-flex h-10 w-full items-center rounded-full border border-black/[0.08] bg-cream p-1 sm:w-auto">
            <button
              type="button"
              class="flex-1 rounded-full px-3.5 py-1.5 text-[12px] font-extrabold transition sm:flex-none whitespace-nowrap"
              :class="mode === 'month' ? 'bg-ink text-white' : 'text-ink-soft hover:text-ink'"
              @click="mode = 'month'"
            >
              Per Bulan
            </button>
            <button
              type="button"
              class="flex-1 rounded-full px-3.5 py-1.5 text-[12px] font-extrabold transition sm:flex-none whitespace-nowrap"
              :class="mode === '30_days' ? 'bg-ink text-white' : 'text-ink-soft hover:text-ink'"
              @click="mode = '30_days'"
            >
              30 Hari
            </button>
            <button
              type="button"
              class="flex-1 rounded-full px-3.5 py-1.5 text-[12px] font-extrabold transition sm:flex-none whitespace-nowrap"
              :class="mode === 'year' ? 'bg-ink text-white' : 'text-ink-soft hover:text-ink'"
              @click="mode = 'year'"
            >
              Per Tahun
            </button>
          </div>
        </div>

        <div v-if="mode === 'month'">
          <label for="rep-month" class="admin-label">Pilih Bulan</label>
          <input id="rep-month" v-model="month" type="month" class="admin-input !h-10 text-[13px]" />
        </div>
        <div v-else-if="mode === 'year'">
          <label for="rep-year" class="admin-label">Pilih Tahun</label>
          <select id="rep-year" v-model="year" class="admin-input !h-10 text-[13px]">
            <option v-for="y in (report?.availableYears ?? [year])" :key="y" :value="y">
              Tahun {{ y }}
            </option>
          </select>
        </div>
        <div v-else>
          <span class="admin-label">Rentang Waktu</span>
          <div class="admin-input flex !h-10 items-center text-[12.5px] font-bold text-ink-soft">
            30 Hari Terakhir
          </div>
        </div>

        <div>
          <label for="rep-status" class="admin-label">Status</label>
          <select id="rep-status" v-model="statusFilter" class="admin-input !h-10 text-[13px]">
            <option value="">Semua status</option>
            <option v-for="st in INVOICE_STATUSES" :key="st" :value="st">
              {{ DOCUMENT_STATUS_LABELS[st] }}
            </option>
          </select>
        </div>

        <div>
          <label for="rep-search" class="admin-label">Cari</label>
          <div class="relative">
            <Search class="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-mute" :stroke-width="2.2" />
            <input
              id="rep-search"
              v-model="search"
              type="search"
              class="admin-input !h-10 !pl-10 text-[13px]"
              placeholder="No. invoice atau nama pelanggan..."
            />
          </div>
        </div>

        <div class="flex items-end">
          <button
            type="button"
            class="admin-btn admin-btn--soft !h-10"
            :disabled="pending"
            title="Muat ulang"
            @click="refresh()"
          >
            <RefreshCw class="h-4 w-4" :class="pending ? 'animate-spin' : ''" :stroke-width="2.2" />
          </button>
        </div>
      </div>
    </section>

    <div v-if="error && !data" class="admin-card flex flex-col items-start gap-3 p-6 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <p class="text-sm font-extrabold text-ink">Gagal memuat laporan invoice.</p>
        <p class="mt-1 text-[13px] text-ink-soft">{{ getApiErrorMessage(error, 'Periksa koneksi database lalu coba lagi.') }}</p>
      </div>
      <button type="button" class="admin-btn admin-btn--soft admin-btn--sm" @click="refresh()">Coba lagi</button>
    </div>

    <template v-else>
      <!-- KPI Summary -->
      <div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div class="admin-card p-5">
          <div class="flex items-center justify-between">
            <p class="text-[10.5px] font-extrabold uppercase tracking-[0.14em] text-ink-mute">Total Tagihan</p>
            <span class="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-soft text-brand">
              <Wallet class="h-4 w-4" :stroke-width="2.2" />
            </span>
          </div>
          <p class="mt-3 font-display text-[23px] font-extrabold tracking-[-0.03em] text-ink">
            {{ formatRupiah(summary.totalBilled) }}
          </p>
          <p class="mt-1 text-[12px] text-ink-soft">
            {{ report?.period.label || '—' }} · {{ summary.activeCount }} invoice aktif
          </p>
        </div>

        <div class="admin-card p-5">
          <div class="flex items-center justify-between">
            <p class="text-[10.5px] font-extrabold uppercase tracking-[0.14em] text-ink-mute">Sudah Dibayar</p>
            <span class="flex h-9 w-9 items-center justify-center rounded-xl bg-[#e8f3e6] text-[#3f6b3a]">
              <CheckCircle2 class="h-4 w-4" :stroke-width="2.2" />
            </span>
          </div>
          <p class="mt-3 font-display text-[23px] font-extrabold tracking-[-0.03em] text-ink">
            {{ formatRupiah(summary.totalPaid) }}
          </p>
          <p class="mt-1 text-[12px] text-ink-soft">
            {{ collectionRate }}% dari total tagihan
          </p>
        </div>

        <div class="admin-card p-5">
          <div class="flex items-center justify-between">
            <p class="text-[10.5px] font-extrabold uppercase tracking-[0.14em] text-ink-mute">Sisa Piutang</p>
            <span class="flex h-9 w-9 items-center justify-center rounded-xl bg-[#fff1d6] text-[#9a5b00]">
              <Clock class="h-4 w-4" :stroke-width="2.2" />
            </span>
          </div>
          <p class="mt-3 font-display text-[23px] font-extrabold tracking-[-0.03em] text-ink">
            {{ formatRupiah(summary.totalOutstanding) }}
          </p>
          <p class="mt-1 text-[12px] text-ink-soft">Belum bayar &amp; sebagian</p>
        </div>

        <div class="admin-card p-5">
          <div class="flex items-center justify-between">
            <p class="text-[10.5px] font-extrabold uppercase tracking-[0.14em] text-ink-mute">Jumlah Invoice</p>
            <span class="flex h-9 w-9 items-center justify-center rounded-xl bg-ink text-white">
              <Calendar class="h-4 w-4" :stroke-width="2.2" />
            </span>
          </div>
          <p class="mt-3 font-display text-[23px] font-extrabold tracking-[-0.03em] text-ink">
            {{ summary.totalCount }}
          </p>
          <p class="mt-1 text-[12px] text-ink-soft">
            {{ summary.cancelledCount ? `${summary.cancelledCount} dibatalkan` : 'Tidak ada yang batal' }}
          </p>
        </div>
      </div>

      <!-- Filter cepat per status -->
      <div v-if="summary.byStatus.length" class="mt-4 flex flex-wrap gap-2">
        <button
          type="button"
          class="inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-[12px] font-bold transition"
          :class="
            statusFilter === ''
              ? 'border-ink bg-ink text-white'
              : 'border-black/[0.06] bg-white text-ink hover:border-brand/30'
          "
          @click="statusFilter = ''"
        >
          <span>Semua Status</span>
        </button>
        <button
          v-for="st in summary.byStatus"
          :key="st.status"
          type="button"
          class="inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-[12px] font-bold transition"
          :class="
            statusFilter === st.status
              ? 'border-ink bg-ink text-white'
              : 'border-black/[0.06] bg-white text-ink hover:border-brand/30'
          "
          @click="statusFilter = statusFilter === st.status ? '' : st.status"
        >
          <span>{{ st.label }}</span>
          <span :class="statusFilter === st.status ? 'text-white/75' : 'text-ink-mute'">
            {{ st.count }} · {{ formatRupiah(st.total) }}
          </span>
        </button>
      </div>

      <!-- Rekap per bulan (mode tahunan) -->
      <section v-if="mode === 'year' && report?.monthlyBreakdown?.length" class="admin-card mt-5 overflow-hidden">
        <div class="flex items-center justify-between gap-4 border-b border-black/[0.06] px-5 py-4">
          <div>
            <h2 class="font-display text-[17px] font-extrabold tracking-[-0.02em] text-ink">
              Rekap Bulanan {{ report.period.label }}
            </h2>
            <p class="mt-0.5 text-[12px] text-ink-soft">Klik nama bulan untuk melihat rincian bulan tersebut.</p>
          </div>
        </div>
        <div class="overflow-x-auto">
          <table class="w-full text-left text-[13px]">
            <thead>
              <tr class="border-b border-black/[0.06] bg-[#f7faf7] text-[10.5px] font-extrabold uppercase tracking-[0.14em] text-ink-mute">
                <th class="px-5 py-3">Bulan</th>
                <th class="px-5 py-3 text-center">Jumlah</th>
                <th class="px-5 py-3 text-right">Total Tagihan</th>
                <th class="px-5 py-3 text-right">Sudah Dibayar</th>
                <th class="px-5 py-3 text-right">Sisa Piutang</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-black/[0.05]">
              <tr
                v-for="row in report.monthlyBreakdown"
                :key="row.month"
                class="transition-colors hover:bg-[#f7faf7]"
                :class="row.count === 0 ? 'opacity-55' : ''"
              >
                <td class="px-5 py-3">
                  <button
                    type="button"
                    class="font-bold text-ink underline-offset-4 hover:text-brand hover:underline"
                    @click="jumpToMonth(row.month)"
                  >
                    {{ row.label }}
                  </button>
                </td>
                <td class="px-5 py-3 text-center font-semibold text-ink-soft">{{ row.count }}</td>
                <td class="px-5 py-3 text-right font-semibold text-ink">{{ formatRupiah(row.totalBilled) }}</td>
                <td class="px-5 py-3 text-right font-semibold text-[#3f6b3a]">{{ formatRupiah(row.totalPaid) }}</td>
                <td class="px-5 py-3 text-right font-semibold" :class="row.totalOutstanding > 0 ? 'text-[#9a5b00]' : 'text-ink-mute'">
                  {{ formatRupiah(row.totalOutstanding) }}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <!-- Tabel rincian invoice -->
      <section class="admin-card mt-5 overflow-hidden">
        <div class="flex flex-wrap items-center justify-between gap-3 border-b border-black/[0.06] px-5 py-4">
          <div>
            <h2 class="font-display text-[17px] font-extrabold tracking-[-0.02em] text-ink">
              Rincian Invoice · {{ report?.period.label || '—' }}
            </h2>
            <p class="mt-0.5 text-[12px] text-ink-soft">
              Total {{ items.length }} invoice pada filter ini (invoice berstatus Batal tidak masuk total tagihan).
            </p>
          </div>
          <NuxtLink :to="printUrl" class="admin-btn admin-btn--soft admin-btn--sm">
            <Printer class="h-3.5 w-3.5" :stroke-width="2.2" />
            <span>Pratinjau Cetak PDF</span>
          </NuxtLink>
        </div>

        <div v-if="pending && !data" class="space-y-3 p-5">
          <div v-for="n in 4" :key="n" class="h-14 animate-pulse rounded-2xl bg-cream" />
        </div>

        <div v-else-if="!items.length" class="flex flex-col items-center px-6 py-14 text-center">
          <span class="flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-soft text-brand">
            <FileBarChart2 class="h-6 w-6" :stroke-width="2" />
          </span>
          <h3 class="mt-4 font-display text-[18px] font-extrabold text-ink">
            Tidak ada invoice pada periode ini
          </h3>
          <p class="mt-1.5 max-w-sm text-[13px] text-ink-soft">
            Coba pilih bulan/tahun lain atau reset filter status dan pencarian.
          </p>
        </div>

        <template v-else>
          <!-- Desktop -->
          <div class="hidden overflow-x-auto lg:block">
            <table class="w-full text-left text-[13px]">
              <thead>
                <tr class="border-b border-black/[0.06] bg-[#f7faf7] text-[10.5px] font-extrabold uppercase tracking-[0.14em] text-ink-mute">
                  <th class="px-4 py-3 text-center">No</th>
                  <th class="px-4 py-3">Tanggal</th>
                  <th class="px-4 py-3">No. Invoice</th>
                  <th class="px-4 py-3">Pelanggan</th>
                  <th class="px-4 py-3">Status</th>
                  <th class="px-4 py-3 text-right">Total</th>
                  <th class="px-4 py-3 text-right">Dibayar</th>
                  <th class="px-4 py-3 text-right">Sisa</th>
                  <th class="px-4 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-black/[0.05]">
                <tr
                  v-for="(item, idx) in paginatedItems"
                  :key="item.id"
                  class="transition-colors hover:bg-[#f7faf7]"
                  :class="item.status === 'batal' ? 'opacity-60' : ''"
                >
                  <td class="px-4 py-3.5 text-center font-semibold text-ink-mute">{{ startIndex + idx + 1 }}</td>
                  <td class="whitespace-nowrap px-4 py-3.5 text-ink-soft">{{ formatDateId(item.docDate) }}</td>
                  <td class="whitespace-nowrap px-4 py-3.5 font-extrabold text-ink">
                    <NuxtLink :to="`/admin/invoice/${item.id}`" class="hover:text-brand">
                      {{ item.number }}
                    </NuxtLink>
                  </td>
                  <td class="max-w-[220px] truncate px-4 py-3.5 font-medium text-ink">
                    {{ [item.customerName, item.customerAttn].filter(Boolean).join(' ') }}
                  </td>
                  <td class="whitespace-nowrap px-4 py-3.5">
                    <span class="admin-badge" :class="statusClass[item.status] || 'bg-cream text-ink-soft'">
                      {{ DOCUMENT_STATUS_LABELS[item.status] || item.status }}
                    </span>
                  </td>
                  <td class="whitespace-nowrap px-4 py-3.5 text-right font-bold text-ink">
                    {{ formatRupiah(item.total) }}
                  </td>
                  <td class="whitespace-nowrap px-4 py-3.5 text-right font-semibold text-[#3f6b3a]">
                    {{ formatRupiah(item.paidAmount) }}
                  </td>
                  <td class="whitespace-nowrap px-4 py-3.5 text-right font-semibold" :class="item.outstanding > 0 ? 'text-[#9a5b00]' : 'text-ink-mute'">
                    {{ formatRupiah(item.outstanding) }}
                  </td>
                  <td class="whitespace-nowrap px-4 py-3.5 text-right">
                    <NuxtLink
                      :to="`/admin/cetak/${item.id}`"
                      class="admin-btn admin-btn--soft admin-btn--sm"
                      title="Cetak invoice ini"
                    >
                      <Printer class="h-3.5 w-3.5" :stroke-width="2.2" />
                    </NuxtLink>
                  </td>
                </tr>
              </tbody>
              <tfoot>
                <tr class="border-t-2 border-black/[0.08] bg-[#f7faf7] font-extrabold text-ink">
                  <td colspan="5" class="px-4 py-3.5 text-right text-[12px] uppercase tracking-[0.1em]">
                    Total (di luar batal)
                  </td>
                  <td class="whitespace-nowrap px-4 py-3.5 text-right">{{ formatRupiah(summary.totalBilled) }}</td>
                  <td class="whitespace-nowrap px-4 py-3.5 text-right text-[#3f6b3a]">{{ formatRupiah(summary.totalPaid) }}</td>
                  <td class="whitespace-nowrap px-4 py-3.5 text-right text-[#9a5b00]">{{ formatRupiah(summary.totalOutstanding) }}</td>
                  <td />
                </tr>
              </tfoot>
            </table>
          </div>

          <!-- Mobile -->
          <ul class="divide-y divide-black/[0.06] lg:hidden">
            <li v-for="item in paginatedItems" :key="item.id" class="p-4" :class="item.status === 'batal' ? 'opacity-65' : ''">
              <div class="flex items-start justify-between gap-2">
                <div>
                  <NuxtLink :to="`/admin/invoice/${item.id}`" class="font-extrabold text-ink">
                    {{ item.number }}
                  </NuxtLink>
                  <p class="mt-0.5 text-[12.5px] text-ink-soft">{{ item.customerName }}</p>
                </div>
                <span class="admin-badge shrink-0" :class="statusClass[item.status] || 'bg-cream text-ink-soft'">
                  {{ DOCUMENT_STATUS_LABELS[item.status] || item.status }}
                </span>
              </div>
              <div class="mt-3 grid grid-cols-3 gap-2 rounded-xl bg-cream p-3 text-[11.5px]">
                <div>
                  <p class="text-ink-mute">Total</p>
                  <p class="font-bold text-ink">{{ formatRupiah(item.total) }}</p>
                </div>
                <div>
                  <p class="text-ink-mute">Dibayar</p>
                  <p class="font-bold text-[#3f6b3a]">{{ formatRupiah(item.paidAmount) }}</p>
                </div>
                <div>
                  <p class="text-ink-mute">Sisa</p>
                  <p class="font-bold text-[#9a5b00]">{{ formatRupiah(item.outstanding) }}</p>
                </div>
              </div>
              <p class="mt-2 text-[11.5px] text-ink-mute">{{ formatDateId(item.docDate) }}</p>
            </li>
          </ul>

          <AdminPagination
            v-model:page="currentPage"
            v-model:per-page="perPage"
            :total-items="totalItems"
          />
        </template>
      </section>
    </template>
  </div>
</template>
