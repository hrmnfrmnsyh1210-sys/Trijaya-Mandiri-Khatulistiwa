<script setup lang="ts">
import {
  ArrowLeft,
  Calendar,
  Download,
  FileBarChart2,
  Printer,
  RefreshCw,
  Search,
  TrendingUp,
  Truck,
  Wallet,
} from 'lucide-vue-next'
import type { SiteSettings } from '#shared/content'
import { formatDateId, formatRupiah } from '#shared/documents'
import {
  buildExpensesCsv,
  currentMonthIso,
  EXPENSE_CATEGORIES,
  EXPENSE_CATEGORY_BADGE_CLASSES,
  EXPENSE_CATEGORY_BAR_CLASSES,
  EXPENSE_CATEGORY_LABELS,
  type ExpenseCategory,
  type VehicleExpenseRecord,
} from '#shared/expenses'

useHead({ title: 'Laporan Pengeluaran · Admin Trijaya Mandiri' })
definePageMeta({ layout: 'admin', middleware: 'auth' })

interface ExpenseReportResponse {
  period: {
    mode: 'month' | '30_days' | 'year' | 'all'
    month: string
    year: string
    label: string
  }
  availableYears: string[]
  vehicles: Array<{ id: number; plateNumber: string; name: string }>
  settings: SiteSettings
  summary: {
    totalAmount: number
    totalCount: number
    avgPerTransaction: number
    topCategory: { category: ExpenseCategory; label: string; count: number; total: number } | null
    topVehicle: { vehicleId: number; plateNumber: string; name: string; count: number; total: number } | null
    byCategory: Array<{ category: ExpenseCategory; label: string; count: number; total: number }>
    byVehicle: Array<{ vehicleId: number; plateNumber: string; name: string; count: number; total: number }>
  }
  monthlyBreakdown: Array<{ month: string; label: string; count: number; total: number }>
  items: VehicleExpenseRecord[]
}

const route = useRoute()
const toast = useAdminToast()

const now = new Date()
const initialMode = typeof route.query.mode === 'string' ? route.query.mode : 'month'
const mode = ref<'month' | '30_days' | 'year' | 'all'>(
  initialMode === 'year' || initialMode === '30_days' || initialMode === 'all'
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
const vehicleId = ref(typeof route.query.vehicleId === 'string' ? route.query.vehicleId : '')
const category = ref(typeof route.query.category === 'string' ? route.query.category : '')
const search = ref(typeof route.query.search === 'string' ? route.query.search : '')

const queryParams = computed(() => {
  const params: Record<string, string> = {
    mode: mode.value,
    month: month.value,
    year: year.value,
  }
  if (vehicleId.value) params.vehicleId = vehicleId.value
  if (category.value) params.category = category.value
  if (search.value.trim()) params.search = search.value.trim()
  return params
})

const { data, pending, error, refresh } = await useFetch<ExpenseReportResponse>('/api/admin/expenses/report', {
  key: 'admin-expense-report',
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
const vehicles = computed(() => report.value?.vehicles ?? [])
const summary = computed(() => report.value?.summary ?? {
  totalAmount: 0,
  totalCount: 0,
  avgPerTransaction: 0,
  topCategory: null,
  topVehicle: null,
  byCategory: [],
  byVehicle: [],
})

const printUrl = computed(() => {
  const params = new URLSearchParams(queryParams.value)
  return `/admin/cetak/laporan-pengeluaran?${params.toString()}`
})

const categoryPercent = (total: number) => {
  if (!summary.value.totalAmount || summary.value.totalAmount <= 0) return 0
  return Math.round((total / summary.value.totalAmount) * 100)
}

const jumpToMonth = (targetMonth: string) => {
  mode.value = 'month'
  month.value = targetMonth
}

const exportCsv = () => {
  if (!items.value.length) {
    toast.error('Tidak ada data pengeluaran untuk diekspor.')
    return
  }
  const csv = `\uFEFF${buildExpensesCsv(items.value)}`
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  const suffix = mode.value === 'year'
    ? year.value
    : mode.value === '30_days'
      ? '30-hari'
      : mode.value === 'all'
        ? 'semua'
        : month.value
  link.href = url
  link.download = `laporan-pengeluaran-${suffix}.csv`
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}
</script>

<template>
  <div>
    <AdminPageHeader
      eyebrow="Operasional & Laporan"
      title="Laporan Pengeluaran"
      description="Rekap biaya operasional kendaraan per bulan, 30 hari terakhir, per tahun, atau semua pengeluaran — siap dicetak dan disimpan sebagai PDF dengan kop surat resmi."
    >
      <template #actions>
        <NuxtLink to="/admin/pengeluaran" class="admin-btn admin-btn--soft">
          <ArrowLeft class="h-4 w-4" :stroke-width="2.2" />
          <span>Daftar Pengeluaran</span>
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
      <div class="grid gap-3 md:grid-cols-2 xl:grid-cols-[auto_170px_1fr_180px_1fr_auto]">
        <div>
          <span class="admin-label">Periode</span>
          <div class="inline-flex h-10 w-full flex-wrap items-center rounded-full border border-black/[0.08] bg-cream p-1 sm:w-auto sm:flex-nowrap">
            <button
              type="button"
              class="flex-1 rounded-full px-3 py-1.5 text-[11.5px] font-extrabold transition sm:flex-none whitespace-nowrap"
              :class="mode === 'month' ? 'bg-ink text-white' : 'text-ink-soft hover:text-ink'"
              @click="mode = 'month'"
            >
              Per Bulan
            </button>
            <button
              type="button"
              class="flex-1 rounded-full px-3 py-1.5 text-[11.5px] font-extrabold transition sm:flex-none whitespace-nowrap"
              :class="mode === '30_days' ? 'bg-ink text-white' : 'text-ink-soft hover:text-ink'"
              @click="mode = '30_days'"
            >
              30 Hari
            </button>
            <button
              type="button"
              class="flex-1 rounded-full px-3 py-1.5 text-[11.5px] font-extrabold transition sm:flex-none whitespace-nowrap"
              :class="mode === 'year' ? 'bg-ink text-white' : 'text-ink-soft hover:text-ink'"
              @click="mode = 'year'"
            >
              Per Tahun
            </button>
            <button
              type="button"
              class="flex-1 rounded-full px-3 py-1.5 text-[11.5px] font-extrabold transition sm:flex-none whitespace-nowrap"
              :class="mode === 'all' ? 'bg-ink text-white' : 'text-ink-soft hover:text-ink'"
              @click="mode = 'all'"
            >
              Semua
            </button>
          </div>
        </div>

        <div v-if="mode === 'month'">
          <label for="exp-rep-month" class="admin-label">Pilih Bulan</label>
          <input id="exp-rep-month" v-model="month" type="month" class="admin-input !h-10 text-[13px]" />
        </div>
        <div v-else-if="mode === 'year'">
          <label for="exp-rep-year" class="admin-label">Pilih Tahun</label>
          <select id="exp-rep-year" v-model="year" class="admin-input !h-10 text-[13px]">
            <option v-for="y in (report?.availableYears ?? [year])" :key="y" :value="y">
              Tahun {{ y }}
            </option>
          </select>
        </div>
        <div v-else>
          <span class="admin-label">Rentang Waktu</span>
          <div class="admin-input flex !h-10 items-center text-[12.5px] font-bold text-ink-soft">
            {{ mode === '30_days' ? '30 Hari Terakhir' : 'Semua Waktu' }}
          </div>
        </div>

        <div>
          <label for="exp-rep-veh" class="admin-label">Kendaraan</label>
          <select id="exp-rep-veh" v-model="vehicleId" class="admin-input !h-10 text-[13px]">
            <option value="">Semua kendaraan</option>
            <option v-for="v in vehicles" :key="v.id" :value="String(v.id)">
              {{ v.plateNumber }} — {{ v.name }}
            </option>
          </select>
        </div>

        <div>
          <label for="exp-rep-cat" class="admin-label">Kategori</label>
          <select id="exp-rep-cat" v-model="category" class="admin-input !h-10 text-[13px]">
            <option value="">Semua kategori</option>
            <option v-for="cat in EXPENSE_CATEGORIES" :key="cat" :value="cat">
              {{ EXPENSE_CATEGORY_LABELS[cat] }}
            </option>
          </select>
        </div>

        <div>
          <label for="exp-rep-search" class="admin-label">Cari</label>
          <div class="relative">
            <Search class="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-mute" :stroke-width="2.2" />
            <input
              id="exp-rep-search"
              v-model="search"
              type="search"
              class="admin-input !h-10 !pl-10 text-[13px]"
              placeholder="Uraian, bengkel, sopir..."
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
        <p class="text-sm font-extrabold text-ink">Gagal memuat laporan pengeluaran.</p>
        <p class="mt-1 text-[13px] text-ink-soft">{{ getApiErrorMessage(error, 'Periksa koneksi database lalu coba lagi.') }}</p>
      </div>
      <button type="button" class="admin-btn admin-btn--soft admin-btn--sm" @click="refresh()">Coba lagi</button>
    </div>

    <template v-else>
      <!-- KPI Summary -->
      <div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div class="admin-card p-5">
          <div class="flex items-center justify-between">
            <p class="text-[10.5px] font-extrabold uppercase tracking-[0.14em] text-ink-mute">Total Pengeluaran</p>
            <span class="flex h-9 w-9 items-center justify-center rounded-xl bg-[#fff1d6] text-[#9a5b00]">
              <Wallet class="h-4 w-4" :stroke-width="2.2" />
            </span>
          </div>
          <p class="mt-3 font-display text-[23px] font-extrabold tracking-[-0.03em] text-ink">
            {{ formatRupiah(summary.totalAmount) }}
          </p>
          <p class="mt-1 text-[12px] text-ink-soft">
            {{ report?.period.label || '—' }} · {{ summary.totalCount }} transaksi
          </p>
        </div>

        <div class="admin-card p-5">
          <div class="flex items-center justify-between">
            <p class="text-[10.5px] font-extrabold uppercase tracking-[0.14em] text-ink-mute">Rata-rata / Transaksi</p>
            <span class="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-soft text-brand">
              <Calendar class="h-4 w-4" :stroke-width="2.2" />
            </span>
          </div>
          <p class="mt-3 font-display text-[23px] font-extrabold tracking-[-0.03em] text-ink">
            {{ formatRupiah(summary.avgPerTransaction) }}
          </p>
          <p class="mt-1 text-[12px] text-ink-soft">Dari {{ summary.totalCount }} catatan</p>
        </div>

        <div class="admin-card p-5">
          <div class="flex items-center justify-between">
            <p class="text-[10.5px] font-extrabold uppercase tracking-[0.14em] text-ink-mute">Kategori Terbesar</p>
            <span class="flex h-9 w-9 items-center justify-center rounded-xl bg-[#eef2fb] text-[#3f5aa6]">
              <TrendingUp class="h-4 w-4" :stroke-width="2.2" />
            </span>
          </div>
          <p class="mt-3 truncate font-display text-[20px] font-extrabold tracking-[-0.02em] text-ink">
            {{ summary.topCategory ? summary.topCategory.label : '—' }}
          </p>
          <p class="mt-1 text-[12px] text-ink-soft">
            {{ summary.topCategory ? `${formatRupiah(summary.topCategory.total)} (${categoryPercent(summary.topCategory.total)}%)` : 'Belum ada data' }}
          </p>
        </div>

        <div class="admin-card p-5">
          <div class="flex items-center justify-between">
            <p class="text-[10.5px] font-extrabold uppercase tracking-[0.14em] text-ink-mute">Armada Terbanyak</p>
            <span class="flex h-9 w-9 items-center justify-center rounded-xl bg-ink text-white">
              <Truck class="h-4 w-4" :stroke-width="2.2" />
            </span>
          </div>
          <p class="mt-3 truncate font-display text-[20px] font-extrabold tracking-[-0.02em] text-ink">
            {{ summary.topVehicle ? summary.topVehicle.plateNumber : '—' }}
          </p>
          <p class="mt-1 truncate text-[12px] text-ink-soft">
            {{ summary.topVehicle ? `${formatRupiah(summary.topVehicle.total)} · ${summary.topVehicle.name}` : 'Belum ada data' }}
          </p>
        </div>
      </div>

      <!-- Breakdown per kategori & per kendaraan -->
      <div v-if="summary.byCategory.length || summary.byVehicle.length" class="mt-5 grid gap-5 lg:grid-cols-2">
        <section class="admin-card p-5">
          <h2 class="font-display text-[16px] font-extrabold tracking-[-0.02em] text-ink">
            Rekap per Kategori
          </h2>
          <div class="mt-3 space-y-2.5">
            <div v-for="cat in summary.byCategory" :key="cat.category" class="space-y-1">
              <div class="flex items-center justify-between text-[12.5px]">
                <span class="font-bold text-ink">{{ cat.label }} <span class="text-ink-mute">({{ cat.count }})</span></span>
                <span class="font-extrabold text-ink">{{ formatRupiah(cat.total) }} ({{ categoryPercent(cat.total) }}%)</span>
              </div>
              <div class="h-2 overflow-hidden rounded-full bg-cream">
                <div
                  class="h-full rounded-full transition-all"
                  :class="EXPENSE_CATEGORY_BAR_CLASSES[cat.category]"
                  :style="{ width: `${categoryPercent(cat.total)}%` }"
                />
              </div>
            </div>
          </div>
        </section>

        <section class="admin-card p-5">
          <h2 class="font-display text-[16px] font-extrabold tracking-[-0.02em] text-ink">
            Rekap per Armada
          </h2>
          <div class="mt-3 divide-y divide-black/[0.05]">
            <div v-for="veh in summary.byVehicle" :key="veh.vehicleId" class="flex items-center justify-between gap-3 py-2.5 text-[13px]">
              <div class="min-w-0">
                <span class="inline-flex rounded-lg bg-ink px-2 py-0.5 font-display text-[11px] font-extrabold text-white">
                  {{ veh.plateNumber }}
                </span>
                <span class="ml-2 font-semibold text-ink-soft">{{ veh.name }}</span>
              </div>
              <div class="shrink-0 text-right">
                <p class="font-extrabold text-ink">{{ formatRupiah(veh.total) }}</p>
                <p class="text-[11px] text-ink-mute">{{ veh.count }} transaksi</p>
              </div>
            </div>
          </div>
        </section>
      </div>

      <!-- Rekap bulanan (khusus mode tahunan) -->
      <section v-if="mode === 'year' && report?.monthlyBreakdown?.length" class="admin-card mt-5 overflow-hidden">
        <div class="border-b border-black/[0.06] px-5 py-4">
          <h2 class="font-display text-[17px] font-extrabold tracking-[-0.02em] text-ink">
            Rekap Bulanan {{ report.period.label }}
          </h2>
          <p class="mt-0.5 text-[12px] text-ink-soft">Klik nama bulan untuk melihat rincian bulan tersebut.</p>
        </div>
        <div class="overflow-x-auto">
          <table class="w-full text-left text-[13px]">
            <thead>
              <tr class="border-b border-black/[0.06] bg-[#f7faf7] text-[10.5px] font-extrabold uppercase tracking-[0.14em] text-ink-mute">
                <th class="px-5 py-3">Bulan</th>
                <th class="px-5 py-3 text-center">Transaksi</th>
                <th class="px-5 py-3 text-right">Total Pengeluaran</th>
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
                <td class="px-5 py-3 text-right font-extrabold text-ink">{{ formatRupiah(row.total) }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <!-- Tabel Rincian -->
      <section class="admin-card mt-5 overflow-hidden">
        <div class="flex flex-wrap items-center justify-between gap-3 border-b border-black/[0.06] px-5 py-4">
          <div>
            <h2 class="font-display text-[17px] font-extrabold tracking-[-0.02em] text-ink">
              Rincian Pengeluaran · {{ report?.period.label || '—' }}
            </h2>
            <p class="mt-0.5 text-[12px] text-ink-soft">
              {{ items.length }} transaksi tercatat pada filter ini.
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
            Tidak ada pengeluaran pada periode ini
          </h3>
          <p class="mt-1.5 max-w-sm text-[13px] text-ink-soft">
            Coba pilih bulan/tahun lain atau reset filter kendaraan dan kategori.
          </p>
        </div>

        <template v-else>
          <div class="hidden overflow-x-auto lg:block">
            <table class="w-full text-left text-[13px]">
              <thead>
                <tr class="border-b border-black/[0.06] bg-[#f7faf7] text-[10.5px] font-extrabold uppercase tracking-[0.14em] text-ink-mute">
                  <th class="px-4 py-3 text-center">No</th>
                  <th class="px-4 py-3">Tanggal</th>
                  <th class="px-4 py-3">Kendaraan</th>
                  <th class="px-4 py-3">Kategori</th>
                  <th class="px-4 py-3">Uraian &amp; Vendor</th>
                  <th class="px-4 py-3">Sopir</th>
                  <th class="px-4 py-3 text-right">Nominal</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-black/[0.05]">
                <tr v-for="(item, idx) in paginatedItems" :key="item.id" class="transition-colors hover:bg-[#f7faf7]">
                  <td class="px-4 py-3.5 text-center font-semibold text-ink-mute">{{ startIndex + idx + 1 }}</td>
                  <td class="whitespace-nowrap px-4 py-3.5 text-ink-soft">{{ formatDateId(item.expenseDate) }}</td>
                  <td class="whitespace-nowrap px-4 py-3.5">
                    <span class="inline-flex rounded-lg bg-ink px-2 py-0.5 font-display text-[11px] font-extrabold text-white">
                      {{ item.vehiclePlateNumber }}
                    </span>
                    <span class="ml-1.5 text-[12px] text-ink-soft">{{ item.vehicleName }}</span>
                  </td>
                  <td class="whitespace-nowrap px-4 py-3.5">
                    <span class="admin-badge" :class="EXPENSE_CATEGORY_BADGE_CLASSES[item.category]">
                      {{ EXPENSE_CATEGORY_LABELS[item.category] || item.category }}
                    </span>
                  </td>
                  <td class="max-w-[260px] px-4 py-3.5">
                    <p class="font-bold text-ink">{{ item.description || '—' }}</p>
                    <p v-if="item.vendor" class="text-[11.5px] text-ink-mute">{{ item.vendor }}</p>
                  </td>
                  <td class="whitespace-nowrap px-4 py-3.5 text-ink-soft">{{ item.driverName || '—' }}</td>
                  <td class="whitespace-nowrap px-4 py-3.5 text-right font-extrabold text-ink">{{ formatRupiah(item.amount) }}</td>
                </tr>
              </tbody>
              <tfoot>
                <tr class="border-t-2 border-black/[0.08] bg-[#f7faf7] font-extrabold text-ink">
                  <td colspan="6" class="px-4 py-3.5 text-right text-[12px] uppercase tracking-[0.1em]">
                    Total Pengeluaran
                  </td>
                  <td class="whitespace-nowrap px-4 py-3.5 text-right text-[15px]">{{ formatRupiah(summary.totalAmount) }}</td>
                </tr>
              </tfoot>
            </table>
          </div>

          <!-- Mobile -->
          <ul class="divide-y divide-black/[0.06] lg:hidden">
            <li v-for="item in paginatedItems" :key="item.id" class="p-4">
              <div class="flex items-start justify-between gap-2">
                <div>
                  <span class="inline-flex rounded-lg bg-ink px-2 py-0.5 font-display text-[11px] font-extrabold text-white">
                    {{ item.vehiclePlateNumber }}
                  </span>
                  <span class="admin-badge ml-1.5" :class="EXPENSE_CATEGORY_BADGE_CLASSES[item.category]">
                    {{ EXPENSE_CATEGORY_LABELS[item.category] || item.category }}
                  </span>
                  <p class="mt-1.5 font-bold text-ink">{{ item.description || item.vehicleName }}</p>
                </div>
                <p class="shrink-0 font-display text-[15px] font-extrabold text-ink">{{ formatRupiah(item.amount) }}</p>
              </div>
              <p class="mt-1.5 text-[11.5px] text-ink-mute">
                {{ formatDateId(item.expenseDate) }}{{ item.driverName ? ` · ${item.driverName}` : '' }}{{ item.vendor ? ` · ${item.vendor}` : '' }}
              </p>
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
