<script setup lang="ts">
import {
  ArrowLeft,
  CheckCircle2,
  Container,
  Printer,
  RefreshCw,
  User,
  Wallet,
} from 'lucide-vue-next'
import type { SiteSettings } from '#shared/content'
import { formatDateId, formatRupiah } from '#shared/documents'
import { currentMonthIso } from '#shared/expenses'
import {
  CONTAINER_SIZE_BADGE_CLASSES,
  formatDayNameId,
  LOAD_PAYMENT_STATUS_BADGE_CLASSES,
  LOAD_PAYMENT_STATUS_LABELS,
  LOAD_PAYMENT_STATUSES,
  type DriverLoadRecord,
} from '#shared/loads'

useHead({ title: 'Slip Gaji Supir · Admin Trijaya Mandiri' })
definePageMeta({ layout: 'admin', middleware: 'auth' })

interface SlipResponse {
  driverName: string
  periodLabel: string
  drivers: string[]
  settings: SiteSettings
  summary: {
    totalTrips: number
    count20: number
    count40: number
    count45: number
    totalFee: number
    unpaidFee: number
    paidFee: number
    unpaidIds: number[]
  }
  items: DriverLoadRecord[]
}

const route = useRoute()
const toast = useAdminToast()

const selectedDriver = ref(typeof route.query.driver === 'string' ? route.query.driver : '')
const filterMode = ref<'month' | 'range'>(
  route.query.dateFrom || route.query.dateTo ? 'range' : 'month',
)
const filterMonth = ref(
  typeof route.query.month === 'string' ? route.query.month : currentMonthIso(),
)
const filterDateFrom = ref(typeof route.query.dateFrom === 'string' ? route.query.dateFrom : '')
const filterDateTo = ref(typeof route.query.dateTo === 'string' ? route.query.dateTo : '')
const filterStatus = ref(typeof route.query.status === 'string' ? route.query.status : '')

const queryParams = computed(() => {
  const params: Record<string, string> = {}
  if (selectedDriver.value) params.driver = selectedDriver.value
  if (filterMode.value === 'range') {
    if (filterDateFrom.value) params.dateFrom = filterDateFrom.value
    if (filterDateTo.value) params.dateTo = filterDateTo.value
  } else if (filterMonth.value) {
    params.month = filterMonth.value
  }
  if (filterStatus.value) params.status = filterStatus.value
  return params
})

const { data, pending, error, refresh } = await useFetch<SlipResponse>('/api/admin/loads/slip', {
  key: 'admin-driver-salary-slip',
  query: queryParams,
})

const slip = computed(() => data.value ?? null)
const drivers = computed(() => slip.value?.drivers ?? [])
const items = computed(() => slip.value?.items ?? [])
const summary = computed(() => slip.value?.summary ?? {
  totalTrips: 0,
  count20: 0,
  count40: 0,
  count45: 0,
  totalFee: 0,
  unpaidFee: 0,
  paidFee: 0,
  unpaidIds: [],
})

const printUrl = computed(() => {
  const params = new URLSearchParams(queryParams.value)
  return `/admin/cetak/slip-gaji?${params.toString()}`
})

const markingPaid = ref(false)
const confirmMarkPaidOpen = ref(false)

const markAllPaid = async () => {
  if (!summary.value.unpaidIds.length) return
  markingPaid.value = true
  try {
    await $fetch('/api/admin/loads/mark-paid', {
      method: 'POST',
      body: { ids: summary.value.unpaidIds, paymentStatus: 'dibayar' },
    })
    toast.success(`${summary.value.unpaidIds.length} muatan berhasil ditandai Sudah Dibayar.`)
    confirmMarkPaidOpen.value = false
    await refresh()
  } catch (err: any) {
    toast.error(err?.data?.message || 'Gagal memperbarui status pembayaran.')
  } finally {
    markingPaid.value = false
  }
}

const setThisWeek = () => {
  const now = new Date()
  const day = now.getDay()
  const diffToMonday = day === 0 ? -6 : 1 - day
  const monday = new Date(now)
  monday.setDate(now.getDate() + diffToMonday)
  const sunday = new Date(monday)
  sunday.setDate(monday.getDate() + 6)
  const toIso = (d: Date) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
  filterMode.value = 'range'
  filterDateFrom.value = toIso(monday)
  filterDateTo.value = toIso(sunday)
}
</script>

<template>
  <div>
    <AdminPageHeader
      eyebrow="Muatan & Gaji Supir"
      title="Slip Gaji Supir"
      description="Pilih supir dan periode muatan untuk meninjau rincian feet kontainer, tujuan, dan total gaji sebelum mencetak slip."
    >
      <template #actions>
        <NuxtLink
          to="/admin/muatan"
          class="inline-flex items-center gap-2 rounded-full border border-black/10 bg-white px-4 py-2.5 text-[12.5px] font-bold text-ink transition hover:border-ink"
        >
          <ArrowLeft class="h-4 w-4" />
          <span>Kembali ke Muatan</span>
        </NuxtLink>
        <button
          v-if="summary.unpaidIds.length"
          type="button"
          class="inline-flex items-center gap-2 rounded-full border border-brand/30 bg-brand-soft/60 px-4 py-2.5 text-[12.5px] font-bold text-brand-dark transition hover:bg-brand-soft"
          @click="confirmMarkPaidOpen = true"
        >
          <CheckCircle2 class="h-4 w-4" />
          <span>Tandai Dibayar ({{ summary.unpaidIds.length }})</span>
        </button>
        <NuxtLink
          :to="printUrl"
          target="_blank"
          class="inline-flex items-center gap-2 rounded-full bg-brand px-5 py-2.5 text-[12.5px] font-bold text-white shadow-[0_14px_30px_-14px_rgba(0,148,68,0.85)] transition hover:bg-brand-dark"
        >
          <Printer class="h-4 w-4" />
          <span>Cetak / PDF Slip Gaji</span>
        </NuxtLink>
      </template>
    </AdminPageHeader>

    <!-- Filter Panel -->
    <div class="mb-6 rounded-[26px] border border-black/[0.06] bg-white p-5">
      <div class="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <label class="block">
          <span class="mb-1.5 block text-[11px] font-extrabold uppercase tracking-[0.14em] text-ink-soft">Supir</span>
          <select
            v-model="selectedDriver"
            class="w-full rounded-2xl border border-black/10 bg-[#f8faf8] px-3.5 py-2.5 text-[13.5px] font-bold text-ink outline-none focus:border-brand focus:bg-white"
          >
            <option value="">Semua Supir</option>
            <option v-for="name in drivers" :key="name" :value="name">{{ name }}</option>
          </select>
        </label>

        <div>
          <span class="mb-1.5 block text-[11px] font-extrabold uppercase tracking-[0.14em] text-ink-soft">Mode Periode</span>
          <div class="flex gap-1.5 rounded-2xl bg-[#f1f5f1] p-1">
            <button
              type="button"
              class="flex-1 rounded-xl py-2 text-[12px] font-bold transition"
              :class="filterMode === 'month' ? 'bg-white text-ink shadow-sm' : 'text-ink-soft'"
              @click="filterMode = 'month'"
            >
              Per Bulan
            </button>
            <button
              type="button"
              class="flex-1 rounded-xl py-2 text-[12px] font-bold transition"
              :class="filterMode === 'range' ? 'bg-white text-ink shadow-sm' : 'text-ink-soft'"
              @click="filterMode = 'range'"
            >
              Rentang Tanggal
            </button>
          </div>
        </div>

        <label v-if="filterMode === 'month'" class="block">
          <span class="mb-1.5 block text-[11px] font-extrabold uppercase tracking-[0.14em] text-ink-soft">Bulan</span>
          <input
            v-model="filterMonth"
            type="month"
            class="w-full rounded-2xl border border-black/10 bg-[#f8faf8] px-3.5 py-2.5 text-[13px] font-semibold text-ink outline-none focus:border-brand focus:bg-white"
          />
        </label>
        <div v-else class="grid grid-cols-2 gap-2">
          <label class="block">
            <span class="mb-1.5 block text-[11px] font-extrabold uppercase tracking-[0.14em] text-ink-soft">Dari</span>
            <input
              v-model="filterDateFrom"
              type="date"
              class="w-full rounded-2xl border border-black/10 bg-[#f8faf8] px-2.5 py-2.5 text-[12px] font-semibold text-ink outline-none focus:border-brand focus:bg-white"
            />
          </label>
          <label class="block">
            <span class="mb-1.5 block text-[11px] font-extrabold uppercase tracking-[0.14em] text-ink-soft">Sampai</span>
            <input
              v-model="filterDateTo"
              type="date"
              class="w-full rounded-2xl border border-black/10 bg-[#f8faf8] px-2.5 py-2.5 text-[12px] font-semibold text-ink outline-none focus:border-brand focus:bg-white"
            />
          </label>
        </div>

        <label class="block">
          <span class="mb-1.5 block text-[11px] font-extrabold uppercase tracking-[0.14em] text-ink-soft">Status Bayar</span>
          <select
            v-model="filterStatus"
            class="w-full rounded-2xl border border-black/10 bg-[#f8faf8] px-3.5 py-2.5 text-[13px] font-semibold text-ink outline-none focus:border-brand focus:bg-white"
          >
            <option value="">Semua Status</option>
            <option v-for="status in LOAD_PAYMENT_STATUSES" :key="status" :value="status">
              {{ LOAD_PAYMENT_STATUS_LABELS[status] }}
            </option>
          </select>
        </label>
      </div>

      <div class="mt-3 flex flex-wrap items-center gap-2 border-t border-black/[0.05] pt-3">
        <button
          type="button"
          class="rounded-full border border-black/10 bg-[#f8faf8] px-3.5 py-1.5 text-[12px] font-bold text-ink transition hover:border-brand hover:text-brand"
          @click="setThisWeek"
        >
          Minggu Ini (Senin–Minggu)
        </button>
        <button
          type="button"
          class="rounded-full border border-black/10 bg-[#f8faf8] px-3.5 py-1.5 text-[12px] font-bold text-ink transition hover:border-brand hover:text-brand"
          @click="filterMode = 'month'; filterMonth = currentMonthIso()"
        >
          Bulan Ini
        </button>
        <button
          type="button"
          class="ml-auto inline-flex items-center gap-1.5 text-[12px] font-bold text-ink-soft hover:text-brand"
          @click="refresh()"
        >
          <RefreshCw class="h-3.5 w-3.5" :class="pending ? 'animate-spin' : ''" />
          <span>Muat ulang</span>
        </button>
      </div>
    </div>

    <!-- Pratinjau Slip -->
    <div v-if="error" class="rounded-[26px] border border-red-200 bg-red-50 p-8 text-center text-sm text-red-700">
      Gagal memuat data slip gaji. Pastikan tabel database sudah dimigrasi.
    </div>

    <div v-else class="overflow-hidden rounded-[28px] border border-black/[0.07] bg-white shadow-sm">
      <div class="border-b border-black/[0.06] bg-ink px-6 py-5 text-white">
        <div class="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p class="text-[10.5px] font-extrabold uppercase tracking-[0.2em] text-brand">Pratinjau Slip Gaji Supir</p>
            <h2 class="mt-1 flex items-center gap-2 font-display text-[24px] font-extrabold tracking-[-0.03em]">
              <User class="h-5 w-5 text-brand" />
              <span>{{ slip?.driverName || 'Semua Supir' }}</span>
            </h2>
            <p class="mt-1 text-[13px] text-white/70">Periode: {{ slip?.periodLabel || '-' }}</p>
          </div>
          <div class="text-left sm:text-right">
            <p class="text-[10.5px] font-extrabold uppercase tracking-[0.18em] text-white/60">Total Gaji Diterima</p>
            <p class="mt-1 font-display text-[28px] font-extrabold leading-none text-brand">
              {{ formatRupiah(summary.totalFee) }}
            </p>
            <p class="mt-1.5 inline-flex items-center gap-1.5 text-[12px] text-white/75">
              <Container class="h-3.5 w-3.5 text-brand" />
              <span>{{ summary.totalTrips }} muatan ({{ summary.count20 }}× 20" · {{ summary.count40 }}× 40"<span v-if="summary.count45"> · {{ summary.count45 }}× 45"</span>)</span>
            </p>
          </div>
        </div>
      </div>

      <div v-if="!items.length" class="p-10 text-center">
        <Wallet class="mx-auto h-10 w-10 text-ink-soft/40" />
        <p class="mt-3 font-display text-[17px] font-extrabold text-ink">Tidak ada muatan pada periode ini</p>
        <p class="mt-1 text-sm text-ink-soft">Ubah pilihan supir atau periode untuk menampilkan slip gaji.</p>
      </div>

      <div v-else class="overflow-x-auto">
        <table class="w-full min-w-[680px] text-left text-[13px]">
          <thead class="border-b border-black/[0.06] bg-[#f8faf8] text-[10.5px] font-extrabold uppercase tracking-[0.14em] text-ink-soft">
            <tr>
              <th class="px-5 py-3.5">No</th>
              <th class="px-4 py-3.5">Tanggal / Hari</th>
              <th v-if="!selectedDriver" class="px-4 py-3.5">Supir</th>
              <th class="px-4 py-3.5">Feet</th>
              <th class="px-4 py-3.5">Tujuan</th>
              <th class="px-4 py-3.5 text-center">Status</th>
              <th class="px-5 py-3.5 text-right">Biaya Supir</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-black/[0.05]">
            <tr v-for="(item, idx) in items" :key="item.id">
              <td class="px-5 py-3.5 font-semibold text-ink-soft">{{ idx + 1 }}</td>
              <td class="px-4 py-3.5 whitespace-nowrap">
                <p class="font-bold text-ink">{{ formatDateId(item.loadDate) }}</p>
                <p class="text-[11px] text-ink-soft">{{ formatDayNameId(item.loadDate) }}</p>
              </td>
              <td v-if="!selectedDriver" class="px-4 py-3.5 font-extrabold text-ink">{{ item.driverName }}</td>
              <td class="px-4 py-3.5 whitespace-nowrap">
                <span
                  class="inline-flex rounded-full px-2.5 py-1 text-[11px] font-extrabold"
                  :class="CONTAINER_SIZE_BADGE_CLASSES[item.containerSize]"
                >
                  {{ item.containerSize }}
                </span>
              </td>
              <td class="px-4 py-3.5">
                <p class="font-bold text-ink">{{ item.destination }}</p>
                <p v-if="item.containerNo || item.notes" class="text-[11px] text-ink-soft">
                  {{ [item.containerNo, item.notes].filter(Boolean).join(' · ') }}
                </p>
              </td>
              <td class="px-4 py-3.5 text-center whitespace-nowrap">
                <span
                  class="inline-flex rounded-full px-2.5 py-1 text-[11px] font-bold"
                  :class="LOAD_PAYMENT_STATUS_BADGE_CLASSES[item.paymentStatus]"
                >
                  {{ LOAD_PAYMENT_STATUS_LABELS[item.paymentStatus] }}
                </span>
              </td>
              <td class="px-5 py-3.5 text-right font-extrabold whitespace-nowrap text-ink">
                {{ formatRupiah(item.driverFee) }}
              </td>
            </tr>
          </tbody>
          <tfoot class="border-t-2 border-black/[0.08] bg-[#f8faf8]">
            <tr>
              <td :colspan="!selectedDriver ? 6 : 5" class="px-5 py-4 text-right text-[13px] font-extrabold uppercase tracking-[0.08em] text-ink">
                Total Gaji Diterima
              </td>
              <td class="px-5 py-4 text-right font-display text-[19px] font-extrabold whitespace-nowrap text-brand-dark">
                {{ formatRupiah(summary.totalFee) }}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>

    <AdminConfirm
      :open="confirmMarkPaidOpen"
      title="Tandai semua muatan sudah dibayar?"
      :message="`Sebanyak ${summary.unpaidIds.length} muatan dengan total ${formatRupiah(summary.unpaidFee)} akan ditandai Sudah Dibayar.`"
      confirm-label="Ya, Tandai Dibayar"
      :busy="markingPaid"
      @cancel="confirmMarkPaidOpen = false"
      @confirm="markAllPaid"
    />
  </div>
</template>
