<script setup lang="ts">
import {
  ArrowLeft,
  CheckCircle2,
  Container,
  Pencil,
  Plus,
  Printer,
  RefreshCw,
  Trash2,
  User,
  Wallet,
} from 'lucide-vue-next'
import type { SiteSettings } from '#shared/content'
import { formatDateId, formatRupiah, todayIso } from '#shared/documents'
import { currentMonthIso } from '#shared/expenses'
import {
  CONTAINER_SIZE_BADGE_CLASSES,
  CONTAINER_SIZES,
  formatDayNameId,
  LOAD_PAYMENT_STATUS_BADGE_CLASSES,
  LOAD_PAYMENT_STATUS_LABELS,
  LOAD_PAYMENT_STATUSES,
  type ContainerSize,
  type DriverLoadRecord,
  type DriverLoanRecord,
  type DriverSlipSummary,
  type LoadPaymentStatus,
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
    totalLoan: number
    netAmount: number
    unpaidFee: number
    paidFee: number
    unpaidIds: number[]
  }
  items: DriverLoadRecord[]
  loans: DriverLoanRecord[]
  byDriver: DriverSlipSummary[]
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
const loans = computed(() => slip.value?.loans ?? [])
const byDriver = computed(() => slip.value?.byDriver ?? [])
const {
  page: currentPage,
  perPage,
  totalItems,
  paginatedItems,
  startIndex,
} = useAdminPagination(items, 10)
const summary = computed(() => slip.value?.summary ?? {
  totalTrips: 0,
  count20: 0,
  count40: 0,
  count45: 0,
  totalFee: 0,
  totalLoan: 0,
  netAmount: 0,
  unpaidFee: 0,
  paidFee: 0,
  unpaidIds: [],
})

const printUrl = computed(() => {
  const params = new URLSearchParams(queryParams.value)
  return `/admin/cetak/slip-gaji?${params.toString()}`
})

const markingPaid = ref(false)
const markingDriver = ref<string | null>(null)

const unpaidIdsForDriver = (driverName: string) =>
  items.value
    .filter(
      (item) =>
        item.driverName.trim().toLowerCase() === driverName.trim().toLowerCase()
        && item.paymentStatus !== 'dibayar',
    )
    .map((item) => item.id)

const markDriverPaid = async (driverName: string) => {
  const ids = unpaidIdsForDriver(driverName)
  if (!ids.length || markingDriver.value) return
  markingDriver.value = driverName
  try {
    await $fetch('/api/admin/loads/mark-paid', {
      method: 'POST',
      body: { ids, paymentStatus: 'dibayar' },
    })
    toast.success(`Gaji ${driverName} (${ids.length} muatan) ditandai Sudah Dibayar.`)
    await refresh()
  } catch (err: any) {
    toast.error(err?.data?.message || 'Gagal memperbarui status pembayaran.')
  } finally {
    markingDriver.value = null
  }
}

const markAllPaid = async () => {
  if (!summary.value.unpaidIds.length || markingPaid.value) return
  markingPaid.value = true
  try {
    const count = summary.value.unpaidIds.length
    await $fetch('/api/admin/loads/mark-paid', {
      method: 'POST',
      body: { ids: summary.value.unpaidIds, paymentStatus: 'dibayar' },
    })
    toast.success(
      selectedDriver.value
        ? `Gaji ${selectedDriver.value} (${count} muatan) berhasil ditandai Sudah Dibayar.`
        : `${count} muatan berhasil ditandai Sudah Dibayar.`,
    )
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

/* ---------------- Edit Gaji & Status per Baris ---------------- */
const togglingId = ref<number | null>(null)
const toggleItemStatus = async (item: DriverLoadRecord) => {
  if (togglingId.value) return
  togglingId.value = item.id
  const nextStatus: LoadPaymentStatus = item.paymentStatus === 'dibayar' ? 'belum_dibayar' : 'dibayar'
  try {
    await $fetch('/api/admin/loads/mark-paid', {
      method: 'POST',
      body: { ids: [item.id], paymentStatus: nextStatus },
    })
    toast.success(
      nextStatus === 'dibayar'
        ? `Gaji ${item.driverName} (${item.destination}) ditandai Sudah Dibayar.`
        : 'Status gaji dikembalikan ke Belum Dibayar.',
    )
    await refresh()
  } catch (err: any) {
    toast.error(err?.data?.message || 'Gagal mengubah status pembayaran.')
  } finally {
    togglingId.value = null
  }
}

const editModalOpen = ref(false)
const editingId = ref<number | null>(null)
const savingEdit = ref(false)
const editError = ref('')
const editForm = reactive({
  loadDate: '',
  driverName: '',
  containerSize: '20"' as ContainerSize,
  destination: '',
  containerNo: '',
  ownerName: '',
  vehicleId: null as number | null,
  driverFee: '',
  paymentStatus: 'belum_dibayar' as LoadPaymentStatus,
  notes: '',
})

const parseFeeNumber = (value: string): number => {
  const cleaned = String(value || '').replace(/[^\d.,]/g, '').replace(/\./g, '').replace(',', '.')
  const num = Number(cleaned)
  return Number.isFinite(num) && num >= 0 ? num : 0
}

const openEditModal = (item: DriverLoadRecord) => {
  editingId.value = item.id
  editForm.loadDate = item.loadDate
  editForm.driverName = item.driverName
  editForm.containerSize = item.containerSize
  editForm.destination = item.destination
  editForm.containerNo = item.containerNo
  editForm.ownerName = item.ownerName || ''
  editForm.vehicleId = item.vehicleId
  editForm.driverFee = String(item.driverFee || 0)
  editForm.paymentStatus = item.paymentStatus
  editForm.notes = item.notes
  editError.value = ''
  editModalOpen.value = true
}

const submitEdit = async () => {
  if (!editingId.value || savingEdit.value) return
  editError.value = ''
  savingEdit.value = true
  try {
    await $fetch(`/api/admin/loads/${editingId.value}`, {
      method: 'PUT',
      body: {
        loadDate: editForm.loadDate,
        driverName: editForm.driverName.trim(),
        containerSize: editForm.containerSize,
        destination: editForm.destination.trim(),
        containerNo: editForm.containerNo.trim(),
        ownerName: editForm.ownerName.trim(),
        vehicleId: editForm.vehicleId,
        driverFee: parseFeeNumber(editForm.driverFee),
        paymentStatus: editForm.paymentStatus,
        notes: editForm.notes.trim(),
      },
    })
    toast.success('Gaji supir berhasil diperbarui.')
    editModalOpen.value = false
    await refresh()
  } catch (err: any) {
    editError.value = err?.data?.message || 'Gagal memperbarui gaji supir.'
  } finally {
    savingEdit.value = false
  }
}

/* ---------------- Pinjaman Supir ---------------- */
const loanModalOpen = ref(false)
const editingLoanId = ref<number | null>(null)
const savingLoan = ref(false)
const loanError = ref('')
const loanForm = reactive({
  loanDate: todayIso(),
  driverName: '',
  amount: '',
  notes: '',
})

const openCreateLoan = () => {
  editingLoanId.value = null
  loanForm.loanDate = todayIso()
  loanForm.driverName = selectedDriver.value || drivers.value[0] || ''
  loanForm.amount = ''
  loanForm.notes = ''
  loanError.value = ''
  loanModalOpen.value = true
}

const openEditLoan = (loan: DriverLoanRecord) => {
  editingLoanId.value = loan.id
  loanForm.loanDate = loan.loanDate
  loanForm.driverName = loan.driverName
  loanForm.amount = String(loan.amount || 0)
  loanForm.notes = loan.notes
  loanError.value = ''
  loanModalOpen.value = true
}

const submitLoan = async () => {
  if (savingLoan.value) return
  loanError.value = ''
  const driverName = loanForm.driverName.trim()
  const amount = parseFeeNumber(loanForm.amount)
  if (!loanForm.loanDate) {
    loanError.value = 'Pilih tanggal pinjaman.'
    return
  }
  if (!driverName) {
    loanError.value = 'Nama supir wajib diisi.'
    return
  }
  if (amount <= 0) {
    loanError.value = 'Jumlah pinjaman harus lebih dari 0.'
    return
  }
  savingLoan.value = true
  try {
    const body = {
      loanDate: loanForm.loanDate,
      driverName,
      amount,
      notes: loanForm.notes.trim(),
    }
    if (editingLoanId.value) {
      await $fetch(`/api/admin/loans/${editingLoanId.value}`, { method: 'PUT', body })
      toast.success('Pinjaman supir diperbarui.')
    } else {
      await $fetch('/api/admin/loans', { method: 'POST', body })
      toast.success('Pinjaman supir ditambahkan.')
    }
    loanModalOpen.value = false
    await refresh()
  } catch (err: any) {
    loanError.value = err?.data?.message || 'Gagal menyimpan pinjaman supir.'
  } finally {
    savingLoan.value = false
  }
}

const deleteLoanTarget = ref<DriverLoanRecord | null>(null)
const deletingLoan = ref(false)
const confirmDeleteLoan = async () => {
  if (!deleteLoanTarget.value || deletingLoan.value) return
  deletingLoan.value = true
  try {
    await $fetch(`/api/admin/loans/${deleteLoanTarget.value.id}`, { method: 'DELETE' })
    toast.success('Pinjaman supir dihapus.')
    deleteLoanTarget.value = null
    await refresh()
  } catch (err: any) {
    toast.error(err?.data?.message || 'Gagal menghapus pinjaman supir.')
  } finally {
    deletingLoan.value = false
  }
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
          class="inline-flex items-center gap-2 rounded-full border border-brand/30 bg-brand-soft/70 px-4 py-2.5 text-[12.5px] font-bold text-brand-dark transition hover:bg-brand-soft disabled:opacity-60"
          :disabled="markingPaid"
          @click="markAllPaid"
        >
          <CheckCircle2 class="h-4 w-4" />
          <span>{{ markingPaid ? 'Menyimpan...' : `Tandai Sudah Dibayar (${summary.unpaidIds.length})` }}</span>
        </button>
        <span
          v-else-if="items.length"
          class="inline-flex items-center gap-1.5 rounded-full bg-brand-soft px-4 py-2.5 text-[12.5px] font-extrabold text-brand-dark"
        >
          <CheckCircle2 class="h-4 w-4 text-brand" />
          <span>Sudah Dibayar</span>
        </span>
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
            <p class="text-[10.5px] font-extrabold uppercase tracking-[0.18em] text-white/60">Total Gaji Diterima (Setelah Pinjaman)</p>
            <p class="mt-1 font-display text-[28px] font-extrabold leading-none text-brand">
              {{ formatRupiah(summary.netAmount) }}
            </p>
            <p class="mt-1.5 inline-flex items-center gap-1.5 text-[12px] text-white/75">
              <Container class="h-3.5 w-3.5 text-brand" />
              <span>{{ summary.totalTrips }} muatan ({{ summary.count20 }}× 20" · {{ summary.count40 }}× 40"<span v-if="summary.count45"> · {{ summary.count45 }}× 45"</span>)</span>
            </p>
            <p class="mt-1 text-[12px] text-white/70">
              Red {{ formatRupiah(summary.totalFee) }} · Pinjaman {{ formatRupiah(summary.totalLoan) }}
            </p>
            <div v-if="items.length" class="mt-3 flex sm:justify-end">
              <button
                v-if="summary.unpaidIds.length"
                type="button"
                class="inline-flex items-center gap-1.5 rounded-full bg-brand px-4 py-1.5 text-[12px] font-bold text-white transition hover:bg-brand-dark disabled:opacity-60"
                :disabled="markingPaid"
                @click="markAllPaid"
              >
                <CheckCircle2 class="h-3.5 w-3.5" />
                <span>{{ markingPaid ? 'Memproses...' : 'Bayar Sekarang (Tandai Lunas)' }}</span>
              </button>
              <span
                v-else
                class="inline-flex items-center gap-1.5 rounded-full bg-brand/20 px-3.5 py-1 text-[11.5px] font-extrabold text-brand"
              >
                <CheckCircle2 class="h-3.5 w-3.5" />
                <span>Gaji Sudah Dibayar</span>
              </span>
            </div>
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
              <th class="px-4 py-3.5 text-right">Biaya Supir</th>
              <th class="px-5 py-3.5 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-black/[0.05]">
            <tr v-for="(item, idx) in paginatedItems" :key="item.id">
              <td class="px-5 py-3.5 font-semibold text-ink-soft">{{ startIndex + idx + 1 }}</td>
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
                <button
                  type="button"
                  class="inline-flex rounded-full px-2.5 py-1 text-[11px] font-bold transition hover:opacity-80"
                  :class="LOAD_PAYMENT_STATUS_BADGE_CLASSES[item.paymentStatus]"
                  :disabled="togglingId === item.id"
                  title="Klik untuk ubah status pembayaran"
                  @click="toggleItemStatus(item)"
                >
                  {{ LOAD_PAYMENT_STATUS_LABELS[item.paymentStatus] }}
                </button>
              </td>
              <td class="px-4 py-3.5 text-right font-extrabold whitespace-nowrap text-ink">
                {{ formatRupiah(item.driverFee) }}
              </td>
              <td class="px-5 py-3.5 text-right whitespace-nowrap">
                <button
                  type="button"
                  class="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#eef4ef] text-ink-soft transition hover:bg-brand hover:text-white"
                  title="Edit Gaji Supir"
                  @click="openEditModal(item)"
                >
                  <Pencil class="h-3.5 w-3.5" />
                </button>
              </td>
            </tr>
          </tbody>
          <tfoot class="border-t-2 border-black/[0.08] bg-[#f8faf8]">
            <tr>
              <td :colspan="!selectedDriver ? 6 : 5" class="px-5 py-4 text-right text-[13px] font-extrabold uppercase tracking-[0.08em] text-ink">
                Total Red (Gaji)
              </td>
              <td class="px-4 py-4 text-right font-display text-[19px] font-extrabold whitespace-nowrap text-brand-dark">
                {{ formatRupiah(summary.totalFee) }}
              </td>
              <td />
            </tr>
          </tfoot>
        </table>
      </div>
      <AdminPagination
        v-if="items.length"
        v-model:page="currentPage"
        v-model:per-page="perPage"
        :total-items="totalItems"
      />
    </div>

    <!-- Rekap Pendapatan per Supir (setelah dipotong pinjaman masing-masing) -->
    <div v-if="byDriver.length > 1" class="mt-6 overflow-hidden rounded-[28px] border border-black/[0.07] bg-white shadow-sm">
      <div class="border-b border-black/[0.06] px-6 py-4">
        <p class="text-[10.5px] font-extrabold uppercase tracking-[0.18em] text-brand">Rekap Pendapatan</p>
        <h2 class="mt-1 font-display text-[20px] font-extrabold tracking-[-0.03em] text-ink">Pendapatan per Supir</h2>
        <p class="mt-0.5 text-[12.5px] text-ink-soft">Pinjaman setiap supir dipotong dari pendapatannya masing-masing.</p>
      </div>
      <div class="overflow-x-auto">
        <table class="w-full min-w-[620px] text-left text-[13px]">
          <thead class="border-b border-black/[0.06] bg-[#f8faf8] text-[10.5px] font-extrabold uppercase tracking-[0.14em] text-ink-soft">
            <tr>
              <th class="px-5 py-3.5">Supir</th>
              <th class="px-4 py-3.5 text-center">Muatan</th>
              <th class="px-4 py-3.5 text-right">Red (Gaji)</th>
              <th class="px-4 py-3.5 text-right">Pinjaman</th>
              <th class="px-4 py-3.5 text-right">Hasil</th>
              <th class="px-5 py-3.5 text-center">Status Bayar</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-black/[0.05]">
            <tr v-for="drv in byDriver" :key="drv.driverName">
              <td class="px-5 py-3.5 font-extrabold text-ink">{{ drv.driverName }}</td>
              <td class="px-4 py-3.5 text-center font-semibold text-ink-soft">{{ drv.totalTrips }} rit</td>
              <td class="px-4 py-3.5 text-right font-bold whitespace-nowrap text-ink">{{ formatRupiah(drv.totalFee) }}</td>
              <td class="px-4 py-3.5 text-right font-bold whitespace-nowrap text-[#b42318]">{{ formatRupiah(drv.totalLoan) }}</td>
              <td
                class="px-4 py-3.5 text-right font-extrabold whitespace-nowrap"
                :class="drv.netAmount < 0 ? 'text-[#b42318]' : 'text-brand-dark'"
              >
                {{ formatRupiah(drv.netAmount) }}
              </td>
              <td class="px-5 py-3.5 text-center whitespace-nowrap">
                <button
                  v-if="unpaidIdsForDriver(drv.driverName).length"
                  type="button"
                  class="inline-flex items-center gap-1.5 rounded-full bg-brand px-3.5 py-1 text-[11.5px] font-bold text-white transition hover:bg-brand-dark disabled:opacity-60"
                  :disabled="markingDriver === drv.driverName"
                  @click="markDriverPaid(drv.driverName)"
                >
                  <CheckCircle2 class="h-3.5 w-3.5" />
                  <span>{{ markingDriver === drv.driverName ? 'Menyimpan...' : 'Tandai Dibayar' }}</span>
                </button>
                <span
                  v-else
                  class="inline-flex items-center gap-1 rounded-full bg-brand-soft px-3 py-1 text-[11px] font-extrabold text-brand-dark"
                >
                  <CheckCircle2 class="h-3 w-3 text-brand" />
                  <span>Lunas</span>
                </span>
              </td>
            </tr>
          </tbody>
          <tfoot class="border-t-2 border-black/[0.08] bg-[#f8faf8]">
            <tr>
              <td colspan="2" class="px-5 py-4 text-right text-[13px] font-extrabold uppercase tracking-[0.08em] text-ink">Total</td>
              <td class="px-4 py-4 text-right font-bold whitespace-nowrap text-ink">{{ formatRupiah(summary.totalFee) }}</td>
              <td class="px-4 py-4 text-right font-bold whitespace-nowrap text-[#b42318]">{{ formatRupiah(summary.totalLoan) }}</td>
              <td
                class="px-4 py-4 text-right font-display text-[18px] font-extrabold whitespace-nowrap"
                :class="summary.netAmount < 0 ? 'text-[#b42318]' : 'text-brand-dark'"
              >
                {{ formatRupiah(summary.netAmount) }}
              </td>
              <td />
            </tr>
          </tfoot>
        </table>
      </div>
    </div>

    <!-- Pinjaman Supir -->
    <div class="mt-6 overflow-hidden rounded-[28px] border border-black/[0.07] bg-white shadow-sm">
      <div class="flex flex-wrap items-center justify-between gap-3 border-b border-black/[0.06] px-6 py-4">
        <div>
          <p class="text-[10.5px] font-extrabold uppercase tracking-[0.18em] text-brand">Catatan Pinjaman</p>
          <h2 class="mt-1 font-display text-[20px] font-extrabold tracking-[-0.03em] text-ink">Pinjaman Supir</h2>
          <p class="mt-0.5 text-[12.5px] text-ink-soft">
            {{ slip?.driverName || 'Semua Supir' }} · Periode: {{ slip?.periodLabel || '-' }}
          </p>
        </div>
        <button
          type="button"
          class="inline-flex items-center gap-2 rounded-full bg-brand px-4 py-2.5 text-[12.5px] font-bold text-white transition hover:bg-brand-dark"
          @click="openCreateLoan"
        >
          <Plus class="h-4 w-4" />
          <span>Tambah Pinjaman</span>
        </button>
      </div>

      <div v-if="!loans.length" class="p-8 text-center">
        <p class="font-display text-[16px] font-extrabold text-ink">Belum ada pinjaman supir</p>
        <p class="mt-1 text-sm text-ink-soft">Tambahkan pinjaman dengan tanggal dan jumlahnya.</p>
      </div>

      <div v-else class="overflow-x-auto">
        <table class="w-full min-w-[560px] text-left text-[13px]">
          <thead class="border-b border-black/[0.06] bg-[#f8faf8] text-[10.5px] font-extrabold uppercase tracking-[0.14em] text-ink-soft">
            <tr>
              <th class="px-5 py-3.5">Tanggal</th>
              <th v-if="!selectedDriver" class="px-4 py-3.5">Supir</th>
              <th class="px-4 py-3.5">Catatan</th>
              <th class="px-4 py-3.5 text-right">Jumlah Pinjaman</th>
              <th class="px-5 py-3.5 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-black/[0.05]">
            <tr v-for="loan in loans" :key="loan.id">
              <td class="px-5 py-3.5 whitespace-nowrap">
                <p class="font-bold text-ink">{{ formatDateId(loan.loanDate) }}</p>
                <p class="text-[11px] text-ink-soft">{{ formatDayNameId(loan.loanDate) }}</p>
              </td>
              <td v-if="!selectedDriver" class="px-4 py-3.5 font-extrabold text-ink">{{ loan.driverName }}</td>
              <td class="px-4 py-3.5 text-ink-soft">{{ loan.notes || '—' }}</td>
              <td class="px-4 py-3.5 text-right font-extrabold whitespace-nowrap text-ink">
                {{ formatRupiah(loan.amount) }}
              </td>
              <td class="px-5 py-3.5 text-right whitespace-nowrap">
                <div class="inline-flex items-center gap-1.5">
                  <button
                    type="button"
                    class="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#eef4ef] text-ink-soft transition hover:bg-brand hover:text-white"
                    title="Edit Pinjaman"
                    @click="openEditLoan(loan)"
                  >
                    <Pencil class="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    class="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#fdecec] text-[#b42318] transition hover:bg-[#b42318] hover:text-white"
                    title="Hapus Pinjaman"
                    @click="deleteLoanTarget = loan"
                  >
                    <Trash2 class="h-3.5 w-3.5" />
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
          <tfoot class="border-t-2 border-black/[0.08] bg-[#f8faf8]">
            <tr>
              <td :colspan="!selectedDriver ? 3 : 2" class="px-5 py-4 text-right text-[13px] font-extrabold uppercase tracking-[0.08em] text-ink">
                Total Pinjaman
              </td>
              <td class="px-4 py-4 text-right font-display text-[18px] font-extrabold whitespace-nowrap text-[#b42318]">
                {{ formatRupiah(summary.totalLoan) }}
              </td>
              <td />
            </tr>
          </tfoot>
        </table>
      </div>

      <div class="grid gap-2 border-t border-black/[0.06] bg-[#f8faf8] px-6 py-5 sm:max-w-md sm:ml-auto">
        <div class="flex items-center justify-between gap-6 text-[13px]">
          <span class="font-bold text-ink-soft">Red (Total Gaji)</span>
          <span class="font-extrabold text-ink">{{ formatRupiah(summary.totalFee) }}</span>
        </div>
        <div class="flex items-center justify-between gap-6 rounded-xl bg-[#fdecec] px-3 py-2 text-[13px]">
          <span class="font-bold text-[#b42318]">Pinjaman</span>
          <span class="font-extrabold text-[#b42318]">{{ formatRupiah(summary.totalLoan) }}</span>
        </div>
        <div class="flex items-center justify-between gap-6 border-t border-black/10 pt-2 text-[14px]">
          <span class="font-extrabold uppercase tracking-[0.08em] text-ink">Hasil</span>
          <span
            class="font-display text-[19px] font-extrabold"
            :class="summary.netAmount < 0 ? 'text-[#b42318]' : 'text-brand-dark'"
          >
            {{ formatRupiah(summary.netAmount) }}
          </span>
        </div>
      </div>
    </div>

    <!-- Modal Pinjaman Supir -->
    <AdminModal
      :open="loanModalOpen"
      :title="editingLoanId ? 'Edit Pinjaman Supir' : 'Tambah Pinjaman Supir'"
      description="Catat tanggal dan jumlah pinjaman supir untuk periode gaji ini."
      size="md"
      @close="loanModalOpen = false"
    >
      <div v-if="loanError" class="mb-4 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-[12.5px] font-medium text-red-700">
        {{ loanError }}
      </div>
      <form id="loan-slip-form" class="space-y-3.5" @submit.prevent="submitLoan">
        <div class="grid gap-3 sm:grid-cols-2">
          <label class="block">
            <span class="mb-1 block text-[11.5px] font-extrabold uppercase tracking-[0.12em] text-ink-soft">Tanggal *</span>
            <input
              v-model="loanForm.loanDate"
              type="date"
              class="w-full rounded-2xl border border-black/10 bg-[#f8faf8] px-3.5 py-2.5 text-[13px] font-semibold text-ink outline-none focus:border-brand focus:bg-white"
            />
          </label>
          <label class="block">
            <span class="mb-1 block text-[11.5px] font-extrabold uppercase tracking-[0.12em] text-ink-soft">Supir *</span>
            <select
              v-model="loanForm.driverName"
              class="w-full rounded-2xl border border-black/10 bg-[#f8faf8] px-3.5 py-2.5 text-[13px] font-bold text-ink outline-none focus:border-brand focus:bg-white"
            >
              <option value="" disabled>Pilih supir</option>
              <option v-for="name in drivers" :key="name" :value="name">{{ name }}</option>
              <option v-if="loanForm.driverName && !drivers.includes(loanForm.driverName)" :value="loanForm.driverName">
                {{ loanForm.driverName }}
              </option>
            </select>
          </label>
        </div>
        <label class="block">
          <span class="mb-1 block text-[11.5px] font-extrabold uppercase tracking-[0.12em] text-ink-soft">Jumlah Pinjaman (Rp) *</span>
          <input
            v-model="loanForm.amount"
            type="text"
            inputmode="numeric"
            class="w-full rounded-2xl border border-black/10 bg-[#f8faf8] px-3.5 py-2.5 text-[14px] font-extrabold text-ink outline-none focus:border-brand focus:bg-white"
            placeholder="Contoh: 1275000"
          />
        </label>
        <label class="block">
          <span class="mb-1 block text-[11.5px] font-extrabold uppercase tracking-[0.12em] text-ink-soft">Catatan</span>
          <textarea
            v-model="loanForm.notes"
            rows="2"
            class="w-full rounded-2xl border border-black/10 bg-[#f8faf8] px-3.5 py-2.5 text-[13px] text-ink outline-none focus:border-brand focus:bg-white"
            placeholder="Catatan tambahan..."
          />
        </label>
      </form>
      <template #footer>
        <button
          type="button"
          class="rounded-full border border-black/10 bg-white px-5 py-2.5 text-[12.5px] font-bold text-ink-soft"
          @click="loanModalOpen = false"
        >
          Batal
        </button>
        <button
          type="submit"
          form="loan-slip-form"
          class="rounded-full bg-brand px-6 py-2.5 text-[12.5px] font-bold text-white hover:bg-brand-dark disabled:opacity-60"
          :disabled="savingLoan"
        >
          {{ savingLoan ? 'Menyimpan...' : 'Simpan Pinjaman' }}
        </button>
      </template>
    </AdminModal>

    <AdminConfirm
      :open="Boolean(deleteLoanTarget)"
      title="Hapus pinjaman supir?"
      :message="deleteLoanTarget ? `Pinjaman ${formatRupiah(deleteLoanTarget.amount)} tanggal ${formatDateId(deleteLoanTarget.loanDate)} akan dihapus.` : ''"
      confirm-label="Ya, Hapus"
      :busy="deletingLoan"
      @cancel="deleteLoanTarget = null"
      @confirm="confirmDeleteLoan"
    />

    <!-- Modal Edit Gaji Supir -->
    <AdminModal
      :open="editModalOpen"
      title="Edit Gaji Supir"
      description="Atur nominal gaji supir dan status pembayarannya untuk muatan ini."
      size="md"
      @close="editModalOpen = false"
    >
      <div v-if="editError" class="mb-4 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-[12.5px] font-medium text-red-700">
        {{ editError }}
      </div>
      <form id="edit-slip-form" class="space-y-3.5" @submit.prevent="submitEdit">
        <div class="rounded-2xl bg-[#f8faf8] p-3.5 text-[12.5px]">
          <p class="font-extrabold text-ink">{{ editForm.driverName }} · {{ editForm.containerSize }} {{ editForm.destination }}</p>
          <p class="mt-0.5 text-ink-soft">
            {{ formatDateId(editForm.loadDate) }} ({{ formatDayNameId(editForm.loadDate) }})
            <span v-if="editForm.containerNo"> · {{ editForm.containerNo }}</span>
          </p>
        </div>

        <div class="grid gap-3 sm:grid-cols-2">
          <label class="block">
            <span class="mb-1 block text-[11.5px] font-extrabold uppercase tracking-[0.12em] text-ink-soft">Biaya Supir (Rp) *</span>
            <input
              v-model="editForm.driverFee"
              type="text"
              inputmode="numeric"
              class="w-full rounded-2xl border border-black/10 bg-[#f8faf8] px-3.5 py-2.5 text-[14px] font-extrabold text-ink outline-none focus:border-brand focus:bg-white"
              placeholder="Contoh: 1500000"
            />
          </label>
          <label class="block">
            <span class="mb-1 block text-[11.5px] font-extrabold uppercase tracking-[0.12em] text-ink-soft">Status Bayar</span>
            <select
              v-model="editForm.paymentStatus"
              class="w-full rounded-2xl border border-black/10 bg-[#f8faf8] px-3.5 py-2.5 text-[13px] font-bold text-ink outline-none focus:border-brand focus:bg-white"
            >
              <option v-for="status in LOAD_PAYMENT_STATUSES" :key="status" :value="status">
                {{ LOAD_PAYMENT_STATUS_LABELS[status] }}
              </option>
            </select>
          </label>
        </div>

        <div class="grid gap-3 sm:grid-cols-3">
          <label class="block">
            <span class="mb-1 block text-[11.5px] font-extrabold uppercase tracking-[0.12em] text-ink-soft">Ukuran Feet</span>
            <select
              v-model="editForm.containerSize"
              class="w-full rounded-2xl border border-black/10 bg-[#f8faf8] px-3.5 py-2.5 text-[13px] font-bold text-ink outline-none focus:border-brand focus:bg-white"
            >
              <option v-for="size in CONTAINER_SIZES" :key="size" :value="size">{{ size }}</option>
            </select>
          </label>
          <label class="block sm:col-span-2">
            <span class="mb-1 block text-[11.5px] font-extrabold uppercase tracking-[0.12em] text-ink-soft">Tujuan</span>
            <input
              v-model="editForm.destination"
              type="text"
              class="w-full rounded-2xl border border-black/10 bg-[#f8faf8] px-3.5 py-2.5 text-[13px] font-semibold text-ink outline-none focus:border-brand focus:bg-white"
            />
          </label>
        </div>

        <label class="block">
          <span class="mb-1 block text-[11.5px] font-extrabold uppercase tracking-[0.12em] text-ink-soft">Catatan</span>
          <textarea
            v-model="editForm.notes"
            rows="2"
            class="w-full rounded-2xl border border-black/10 bg-[#f8faf8] px-3.5 py-2.5 text-[13px] text-ink outline-none focus:border-brand focus:bg-white"
            placeholder="Catatan tambahan..."
          />
        </label>
      </form>
      <template #footer>
        <button
          type="button"
          class="rounded-full border border-black/10 bg-white px-5 py-2.5 text-[12.5px] font-bold text-ink-soft"
          @click="editModalOpen = false"
        >
          Batal
        </button>
        <button
          type="submit"
          form="edit-slip-form"
          class="rounded-full bg-brand px-6 py-2.5 text-[12.5px] font-bold text-white hover:bg-brand-dark disabled:opacity-60"
          :disabled="savingEdit"
        >
          {{ savingEdit ? 'Menyimpan...' : 'Simpan Gaji' }}
        </button>
      </template>
    </AdminModal>

  </div>
</template>
