<script setup lang="ts">
import {
  Calendar,
  Download,
  Gauge,
  Pencil,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Store,
  Trash2,
  TrendingUp,
  Truck,
  User,
  Wallet,
} from 'lucide-vue-next'
import { formatDateId, formatNumberId, formatRupiah, todayIso } from '#shared/documents'
import {
  buildExpensesCsv,
  currentMonthIso,
  EXPENSE_CATEGORIES,
  EXPENSE_CATEGORY_BADGE_CLASSES,
  EXPENSE_CATEGORY_BAR_CLASSES,
  EXPENSE_CATEGORY_LABELS,
  type ExpenseCategory,
  type ExpenseListResponse,
  type VehicleExpenseRecord,
  type VehicleRecord,
} from '#shared/expenses'

useHead({ title: 'Pengeluaran Kendaraan · Admin Trijaya Mandiri' })
definePageMeta({ layout: 'admin', middleware: 'auth' })

const route = useRoute()
const toast = useAdminToast()

const filterMonth = ref(currentMonthIso())
const filterVehicleId = ref(typeof route.query.vehicleId === 'string' ? route.query.vehicleId : '')
const filterCategory = ref('')
const search = ref('')

const queryParams = computed(() => {
  const params: Record<string, string> = {}
  if (filterMonth.value) params.month = filterMonth.value
  if (filterVehicleId.value) params.vehicleId = filterVehicleId.value
  if (filterCategory.value) params.category = filterCategory.value
  if (search.value.trim()) params.search = search.value.trim()
  return params
})

const [expensesRes, vehiclesRes] = await Promise.all([
  useFetch<ExpenseListResponse>('/api/admin/expenses', {
    key: 'admin-expenses-page',
    query: queryParams,
  }),
  useFetch<VehicleRecord[]>('/api/admin/vehicles', {
    key: 'admin-expenses-vehicles',
  }),
])

const { data, pending, error, refresh } = expensesRes
const vehicles = computed(() => vehiclesRes.data.value ?? [])
const items = computed(() => data.value?.items ?? [])
const summary = computed(() => data.value?.summary ?? {
  totalAmount: 0,
  totalCount: 0,
  currentMonthAmount: 0,
  currentMonthCount: 0,
  topCategory: null,
  byCategory: [],
})

const hasActiveFilter = computed(
  () => Boolean(filterMonth.value || filterVehicleId.value || filterCategory.value || search.value.trim()),
)

const resetFilters = () => {
  filterMonth.value = ''
  filterVehicleId.value = ''
  filterCategory.value = ''
  search.value = ''
}

const reloadAll = async () => {
  await Promise.all([refresh(), vehiclesRes.refresh()])
}

interface ExpenseForm {
  vehicleId: string
  expenseDate: string
  category: ExpenseCategory
  amount: string
  odometer: string
  driverName: string
  vendor: string
  description: string
  notes: string
}

const emptyForm = (): ExpenseForm => {
  const defaultVehicleId = filterVehicleId.value
    || String(vehicles.value.find((v) => v.isActive)?.id || vehicles.value[0]?.id || '')
  const matched = vehicles.value.find((v) => String(v.id) === defaultVehicleId)
  return {
    vehicleId: defaultVehicleId,
    expenseDate: todayIso(),
    category: 'bbm',
    amount: '',
    odometer: '',
    driverName: matched?.driverName || '',
    vendor: '',
    description: '',
    notes: '',
  }
}

const form = reactive<ExpenseForm>(emptyForm())
const editingId = ref<number | null>(null)
const modalOpen = ref(false)
const saving = ref(false)
const formError = ref('')

// Isi otomatis nama sopir saat ganti kendaraan (hanya ketika tambah baru & sopir masih kosong/sama dengan sebelumnya)
const lastAutoDriver = ref('')
watch(
  () => form.vehicleId,
  (nextId) => {
    if (editingId.value) return
    const v = vehicles.value.find((item) => String(item.id) === String(nextId))
    if (!form.driverName || form.driverName === lastAutoDriver.value) {
      form.driverName = v?.driverName || ''
      lastAutoDriver.value = v?.driverName || ''
    }
  },
)

const openCreate = () => {
  editingId.value = null
  const fresh = emptyForm()
  lastAutoDriver.value = fresh.driverName
  Object.assign(form, fresh)
  formError.value = ''
  modalOpen.value = true
}

const openEdit = (item: VehicleExpenseRecord) => {
  editingId.value = item.id
  Object.assign(form, {
    vehicleId: String(item.vehicleId),
    expenseDate: item.expenseDate,
    category: item.category,
    amount: String(item.amount),
    odometer: item.odometer != null ? String(item.odometer) : '',
    driverName: item.driverName,
    vendor: item.vendor,
    description: item.description,
    notes: item.notes,
  })
  formError.value = ''
  modalOpen.value = true
}

const closeModal = () => {
  if (saving.value) return
  modalOpen.value = false
}

const save = async () => {
  if (saving.value) return
  saving.value = true
  formError.value = ''
  try {
    const payload = {
      vehicleId: Number(form.vehicleId),
      expenseDate: form.expenseDate,
      category: form.category,
      amount: Number(form.amount),
      odometer: form.odometer.trim() === '' ? null : Number(form.odometer),
      driverName: form.driverName,
      vendor: form.vendor,
      description: form.description,
      notes: form.notes,
    }
    if (editingId.value) {
      await $fetch(`/api/admin/expenses/${editingId.value}`, { method: 'PUT', body: payload })
      toast.success('Catatan pengeluaran berhasil diperbarui.')
    } else {
      await $fetch('/api/admin/expenses', { method: 'POST', body: payload })
      toast.success('Pengeluaran kendaraan berhasil dicatat.')
    }
    modalOpen.value = false
    await reloadAll()
  } catch (err) {
    if (isUnauthorizedError(err)) {
      await navigateTo('/admin/login')
      return
    }
    formError.value = getApiErrorMessage(err, 'Gagal menyimpan catatan pengeluaran.')
  } finally {
    saving.value = false
  }
}

const deleteTarget = ref<VehicleExpenseRecord | null>(null)
const deleting = ref(false)

const confirmDelete = async () => {
  if (!deleteTarget.value || deleting.value) return
  deleting.value = true
  try {
    await $fetch(`/api/admin/expenses/${deleteTarget.value.id}`, { method: 'DELETE' })
    toast.success('Catatan pengeluaran berhasil dihapus.')
    deleteTarget.value = null
    await reloadAll()
  } catch (err) {
    if (isUnauthorizedError(err)) {
      await navigateTo('/admin/login')
      return
    }
    toast.error(getApiErrorMessage(err, 'Gagal menghapus catatan pengeluaran.'))
  } finally {
    deleting.value = false
  }
}

const exportCsv = () => {
  if (!items.value.length) {
    toast.error('Tidak ada data untuk diekspor.')
    return
  }
  const csv = `\uFEFF${buildExpensesCsv(items.value)}`
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  const suffix = filterMonth.value || 'semua'
  link.href = url
  link.download = `pengeluaran-kendaraan-${suffix}.csv`
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}

const categoryPercent = (total: number) => {
  if (!summary.value.totalAmount || summary.value.totalAmount <= 0) return 0
  return Math.round((total / summary.value.totalAmount) * 100)
}
</script>

<template>
  <div>
    <AdminPageHeader
      eyebrow="Operasional & Armada"
      title="Pengeluaran Kendaraan"
      description="Catat dan pantau seluruh biaya operasional armada seperti BBM/solar, servis, oli, ban, tol, dan uang jalan sopir."
    >
      <template #actions>
        <NuxtLink to="/admin/kendaraan" class="admin-btn admin-btn--soft">
          <Truck class="h-4 w-4" :stroke-width="2.2" />
          <span>Kelola Armada</span>
        </NuxtLink>
        <button
          type="button"
          class="admin-btn admin-btn--soft"
          :disabled="!items.length"
          @click="exportCsv"
        >
          <Download class="h-4 w-4" :stroke-width="2.2" />
          <span>Export CSV</span>
        </button>
        <button type="button" class="admin-btn admin-btn--brand" @click="openCreate">
          <Plus class="h-4 w-4" :stroke-width="2.4" />
          <span>Catat Pengeluaran</span>
        </button>
      </template>
    </AdminPageHeader>

    <div v-if="error && !data" class="admin-card flex flex-col items-start gap-3 p-6 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <p class="text-sm font-extrabold text-ink">Gagal memuat data pengeluaran kendaraan.</p>
        <p class="mt-1 text-[13px] text-ink-soft">{{ getApiErrorMessage(error, 'Periksa koneksi database lalu coba lagi.') }}</p>
      </div>
      <button type="button" class="admin-btn admin-btn--soft admin-btn--sm" @click="reloadAll()">Coba lagi</button>
    </div>

    <template v-else>
      <!-- Ringkasan -->
      <div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div class="admin-card p-5">
          <div class="flex items-center justify-between">
            <p class="text-[10.5px] font-extrabold uppercase tracking-[0.14em] text-ink-mute">Total Sesuai Filter</p>
            <span class="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-soft text-brand">
              <Wallet class="h-4 w-4" :stroke-width="2.2" />
            </span>
          </div>
          <p class="mt-3 font-display text-[24px] font-extrabold tracking-[-0.03em] text-ink">
            {{ formatRupiah(summary.totalAmount) }}
          </p>
          <p class="mt-1 text-[12px] text-ink-soft">{{ summary.totalCount }} transaksi tercatat</p>
        </div>

        <div class="admin-card p-5">
          <div class="flex items-center justify-between">
            <p class="text-[10.5px] font-extrabold uppercase tracking-[0.14em] text-ink-mute">Total Bulan Ini</p>
            <span class="flex h-9 w-9 items-center justify-center rounded-xl bg-[#eef2fb] text-[#3f5aa6]">
              <Calendar class="h-4 w-4" :stroke-width="2.2" />
            </span>
          </div>
          <p class="mt-3 font-display text-[24px] font-extrabold tracking-[-0.03em] text-ink">
            {{ formatRupiah(summary.currentMonthAmount) }}
          </p>
          <p class="mt-1 text-[12px] text-ink-soft">{{ summary.currentMonthCount }} transaksi bulan ini</p>
        </div>

        <div class="admin-card p-5">
          <div class="flex items-center justify-between">
            <p class="text-[10.5px] font-extrabold uppercase tracking-[0.14em] text-ink-mute">Kategori Terbesar</p>
            <span class="flex h-9 w-9 items-center justify-center rounded-xl bg-[#fff1d6] text-[#9a5b00]">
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
            <p class="text-[10.5px] font-extrabold uppercase tracking-[0.14em] text-ink-mute">Armada Terdaftar</p>
            <span class="flex h-9 w-9 items-center justify-center rounded-xl bg-ink text-white">
              <Truck class="h-4 w-4" :stroke-width="2.2" />
            </span>
          </div>
          <p class="mt-3 font-display text-[24px] font-extrabold tracking-[-0.03em] text-ink">
            {{ vehicles.length }} unit
          </p>
          <NuxtLink to="/admin/kendaraan" class="mt-1 inline-block text-[12px] font-bold text-brand hover:text-ink">
            Kelola kendaraan →
          </NuxtLink>
        </div>
      </div>

      <!-- Rincian kategori -->
      <section v-if="summary.byCategory.length" class="admin-card mt-5 p-5">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <h2 class="font-display text-[15px] font-extrabold tracking-[-0.02em] text-ink">
            Rincian per kategori
          </h2>
          <p class="text-[12px] font-semibold text-ink-mute">
            Klik kategori untuk memfilter tabel
          </p>
        </div>
        <div class="mt-3 flex flex-wrap gap-2">
          <button
            v-for="cat in summary.byCategory"
            :key="cat.category"
            type="button"
            class="inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-[12px] font-bold transition"
            :class="
              filterCategory === cat.category
                ? 'border-ink bg-ink text-white'
                : 'border-black/[0.06] bg-cream text-ink hover:border-brand/30 hover:bg-white'
            "
            @click="filterCategory = filterCategory === cat.category ? '' : cat.category"
          >
            <span
              class="h-2 w-2 rounded-full"
              :class="filterCategory === cat.category ? 'bg-brand' : EXPENSE_CATEGORY_BAR_CLASSES[cat.category]"
            />
            <span>{{ cat.label }}</span>
            <span :class="filterCategory === cat.category ? 'text-white/80' : 'text-ink-soft'">
              {{ formatRupiah(cat.total) }} ({{ categoryPercent(cat.total) }}%)
            </span>
          </button>
        </div>
      </section>

      <!-- Filter -->
      <section class="admin-card mt-5 p-4 sm:p-5">
        <div class="grid gap-3 md:grid-cols-2 xl:grid-cols-[170px_1fr_200px_1.2fr_auto]">
          <div>
            <label for="filter-month" class="admin-label">Bulan</label>
            <input id="filter-month" v-model="filterMonth" type="month" class="admin-input !h-10 text-[13px]" />
          </div>
          <div>
            <label for="filter-vehicle" class="admin-label">Kendaraan</label>
            <select id="filter-vehicle" v-model="filterVehicleId" class="admin-input !h-10 text-[13px]">
              <option value="">Semua kendaraan</option>
              <option v-for="v in vehicles" :key="v.id" :value="String(v.id)">
                {{ v.plateNumber }} — {{ v.name }}
              </option>
            </select>
          </div>
          <div>
            <label for="filter-category" class="admin-label">Kategori</label>
            <select id="filter-category" v-model="filterCategory" class="admin-input !h-10 text-[13px]">
              <option value="">Semua kategori</option>
              <option v-for="cat in EXPENSE_CATEGORIES" :key="cat" :value="cat">
                {{ EXPENSE_CATEGORY_LABELS[cat] }}
              </option>
            </select>
          </div>
          <div>
            <label for="filter-search" class="admin-label">Cari</label>
            <div class="relative">
              <Search class="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-mute" :stroke-width="2.2" />
              <input
                id="filter-search"
                v-model="search"
                type="search"
                class="admin-input !h-10 !pl-10 text-[13px]"
                placeholder="Uraian, bengkel, sopir..."
              />
            </div>
          </div>
          <div class="flex items-end gap-2">
            <button
              v-if="hasActiveFilter"
              type="button"
              class="admin-btn admin-btn--soft !h-10"
              title="Reset semua filter"
              @click="resetFilters"
            >
              <RotateCcw class="h-4 w-4" :stroke-width="2.2" />
              <span>Reset</span>
            </button>
            <button
              type="button"
              class="admin-btn admin-btn--soft !h-10"
              :disabled="pending"
              title="Muat ulang"
              @click="reloadAll()"
            >
              <RefreshCw class="h-4 w-4" :class="pending ? 'animate-spin' : ''" :stroke-width="2.2" />
            </button>
          </div>
        </div>
      </section>

      <!-- Empty / Notice if no vehicles yet -->
      <div
        v-if="!vehicles.length && !vehiclesRes.pending.value"
        class="admin-card mt-5 flex flex-col items-center px-6 py-14 text-center"
      >
        <span class="flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-soft text-brand">
          <Truck class="h-6 w-6" :stroke-width="2" />
        </span>
        <h2 class="mt-4 font-display text-[19px] font-extrabold tracking-[-0.03em] text-ink">
          Tambahkan kendaraan terlebih dahulu
        </h2>
        <p class="mt-1.5 max-w-md text-[13px] leading-relaxed text-ink-soft">
          Daftarkan nomor polisi dan nama truk operasional di halaman Armada Kendaraan agar setiap pengeluaran tercatat rapi per unit.
        </p>
        <NuxtLink to="/admin/kendaraan" class="admin-btn admin-btn--brand mt-5">
          <Plus class="h-4 w-4" :stroke-width="2.2" />
          <span>Tambah Kendaraan Pertama</span>
        </NuxtLink>
      </div>

      <!-- Loading -->
      <div v-else-if="pending && !data" class="mt-5 space-y-3">
        <div v-for="n in 4" :key="n" class="admin-card h-16 animate-pulse bg-white/70" />
      </div>

      <!-- Empty expenses -->
      <div v-else-if="!items.length" class="admin-card mt-5 flex flex-col items-center px-6 py-14 text-center">
        <span class="flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-soft text-brand">
          <Wallet class="h-6 w-6" :stroke-width="2" />
        </span>
        <h2 class="mt-4 font-display text-[19px] font-extrabold tracking-[-0.03em] text-ink">
          Belum ada catatan pengeluaran
        </h2>
        <p class="mt-1.5 max-w-sm text-[13px] leading-relaxed text-ink-soft">
          {{ hasActiveFilter ? 'Tidak ada pengeluaran yang cocok dengan filter saat ini. Coba reset filter atau pilih bulan lain.' : 'Mulai catat pengeluaran BBM, servis, oli, atau uang jalan kendaraan.' }}
        </p>
        <div class="mt-5 flex flex-wrap justify-center gap-2">
          <button v-if="hasActiveFilter" type="button" class="admin-btn admin-btn--soft" @click="resetFilters">
            Lihat Semua Bulan
          </button>
          <button type="button" class="admin-btn admin-btn--brand" @click="openCreate">
            <Plus class="h-4 w-4" :stroke-width="2.2" />
            <span>Catat Pengeluaran</span>
          </button>
        </div>
      </div>

      <!-- Table Desktop & Cards Mobile -->
      <section v-else class="admin-card mt-5 overflow-hidden">
        <!-- Desktop table -->
        <div class="hidden overflow-x-auto lg:block">
          <table class="w-full text-left text-[13px]">
            <thead>
              <tr class="border-b border-black/[0.06] bg-[#f7faf7] text-[10.5px] font-extrabold uppercase tracking-[0.14em] text-ink-mute">
                <th class="px-5 py-3.5">Tanggal</th>
                <th class="px-5 py-3.5">Kendaraan</th>
                <th class="px-5 py-3.5">Kategori</th>
                <th class="px-5 py-3.5">Uraian &amp; Detail</th>
                <th class="px-5 py-3.5">Sopir</th>
                <th class="px-5 py-3.5 text-right">Nominal</th>
                <th class="px-5 py-3.5 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-black/[0.05]">
              <tr v-for="item in items" :key="item.id" class="transition-colors hover:bg-[#f7faf7]">
                <td class="whitespace-nowrap px-5 py-4 font-semibold text-ink-soft">
                  {{ formatDateId(item.expenseDate) }}
                </td>
                <td class="px-5 py-4">
                  <span class="inline-flex rounded-lg bg-ink px-2 py-0.5 font-display text-[11.5px] font-extrabold tracking-[0.05em] text-white">
                    {{ item.vehiclePlateNumber }}
                  </span>
                  <p class="mt-1 text-[12px] font-medium text-ink-soft">{{ item.vehicleName }}</p>
                </td>
                <td class="whitespace-nowrap px-5 py-4">
                  <span class="admin-badge" :class="EXPENSE_CATEGORY_BADGE_CLASSES[item.category]">
                    {{ EXPENSE_CATEGORY_LABELS[item.category] || item.category }}
                  </span>
                </td>
                <td class="max-w-[300px] px-5 py-4">
                  <p class="font-bold text-ink">{{ item.description || '—' }}</p>
                  <div class="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11.5px] text-ink-mute">
                    <span v-if="item.vendor" class="inline-flex items-center gap-1">
                      <Store class="h-3 w-3" :stroke-width="2.2" /> {{ item.vendor }}
                    </span>
                    <span v-if="item.odometer != null" class="inline-flex items-center gap-1">
                      <Gauge class="h-3 w-3" :stroke-width="2.2" /> {{ formatNumberId(item.odometer) }} km
                    </span>
                  </div>
                  <p v-if="item.notes" class="mt-1 line-clamp-1 text-[11.5px] text-ink-soft">{{ item.notes }}</p>
                </td>
                <td class="whitespace-nowrap px-5 py-4 font-medium text-ink-soft">
                  {{ item.driverName || '—' }}
                </td>
                <td class="whitespace-nowrap px-5 py-4 text-right font-display text-[15px] font-extrabold text-ink">
                  {{ formatRupiah(item.amount) }}
                </td>
                <td class="whitespace-nowrap px-5 py-4 text-right">
                  <div class="inline-flex items-center gap-1.5">
                    <button
                      type="button"
                      class="admin-btn admin-btn--soft admin-btn--sm"
                      title="Edit"
                      @click="openEdit(item)"
                    >
                      <Pencil class="h-3.5 w-3.5" :stroke-width="2.3" />
                    </button>
                    <button
                      type="button"
                      class="admin-btn admin-btn--danger admin-btn--sm"
                      title="Hapus"
                      @click="deleteTarget = item"
                    >
                      <Trash2 class="h-3.5 w-3.5" :stroke-width="2.3" />
                    </button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <!-- Mobile cards -->
        <ul class="divide-y divide-black/[0.06] lg:hidden">
          <li v-for="item in items" :key="item.id" class="p-4">
            <div class="flex items-start justify-between gap-3">
              <div>
                <div class="flex flex-wrap items-center gap-2">
                  <span class="inline-flex rounded-lg bg-ink px-2 py-0.5 font-display text-[11px] font-extrabold tracking-[0.05em] text-white">
                    {{ item.vehiclePlateNumber }}
                  </span>
                  <span class="admin-badge" :class="EXPENSE_CATEGORY_BADGE_CLASSES[item.category]">
                    {{ EXPENSE_CATEGORY_LABELS[item.category] || item.category }}
                  </span>
                </div>
                <p class="mt-2 font-bold text-ink">{{ item.description || item.vehicleName }}</p>
              </div>
              <p class="shrink-0 font-display text-[16px] font-extrabold text-ink">
                {{ formatRupiah(item.amount) }}
              </p>
            </div>
            <div class="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-ink-soft">
              <span>{{ formatDateId(item.expenseDate) }}</span>
              <span v-if="item.driverName" class="inline-flex items-center gap-1">
                <User class="h-3 w-3 text-ink-mute" /> {{ item.driverName }}
              </span>
              <span v-if="item.vendor" class="inline-flex items-center gap-1">
                <Store class="h-3 w-3 text-ink-mute" /> {{ item.vendor }}
              </span>
              <span v-if="item.odometer != null" class="inline-flex items-center gap-1">
                <Gauge class="h-3 w-3 text-ink-mute" /> {{ formatNumberId(item.odometer) }} km
              </span>
            </div>
            <p v-if="item.notes" class="mt-2 rounded-xl bg-cream px-3 py-2 text-[12px] text-ink-soft">{{ item.notes }}</p>
            <div class="mt-3 flex justify-end gap-2">
              <button type="button" class="admin-btn admin-btn--soft admin-btn--sm" @click="openEdit(item)">
                <Pencil class="h-3.5 w-3.5" :stroke-width="2.3" /> Edit
              </button>
              <button type="button" class="admin-btn admin-btn--danger admin-btn--sm" @click="deleteTarget = item">
                <Trash2 class="h-3.5 w-3.5" :stroke-width="2.3" /> Hapus
              </button>
            </div>
          </li>
        </ul>
      </section>
    </template>

    <!-- Modal Tambah / Edit -->
    <AdminModal
      :open="modalOpen"
      :title="editingId ? 'Edit Pengeluaran' : 'Catat Pengeluaran Kendaraan'"
      description="Isi detail biaya operasional yang dikeluarkan untuk armada."
      size="lg"
      @close="closeModal"
    >
      <form id="expense-form" class="space-y-4" @submit.prevent="save">
        <div
          v-if="!vehicles.length"
          class="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-[13px] font-semibold text-amber-800"
        >
          Belum ada kendaraan terdaftar.
          <NuxtLink to="/admin/kendaraan" class="underline" @click="modalOpen = false">Tambahkan kendaraan dulu</NuxtLink>
          sebelum mencatat pengeluaran.
        </div>

        <div class="grid gap-4 sm:grid-cols-2">
          <div>
            <label for="exp-vehicle" class="admin-label">Kendaraan *</label>
            <select id="exp-vehicle" v-model="form.vehicleId" class="admin-input" required :disabled="saving || !vehicles.length">
              <option value="" disabled>Pilih kendaraan...</option>
              <option v-for="v in vehicles" :key="v.id" :value="String(v.id)">
                {{ v.plateNumber }} — {{ v.name }}{{ v.isActive ? '' : ' (Nonaktif)' }}
              </option>
            </select>
          </div>
          <div>
            <label for="exp-date" class="admin-label">Tanggal *</label>
            <input id="exp-date" v-model="form.expenseDate" type="date" class="admin-input" required :disabled="saving" />
          </div>
          <div>
            <label for="exp-category" class="admin-label">Kategori *</label>
            <select id="exp-category" v-model="form.category" class="admin-input" required :disabled="saving">
              <option v-for="cat in EXPENSE_CATEGORIES" :key="cat" :value="cat">
                {{ EXPENSE_CATEGORY_LABELS[cat] }}
              </option>
            </select>
          </div>
          <div>
            <label for="exp-amount" class="admin-label">Nominal (Rp) *</label>
            <input
              id="exp-amount"
              v-model="form.amount"
              type="number"
              min="1"
              step="any"
              class="admin-input"
              required
              :disabled="saving"
              placeholder="Contoh: 500000"
            />
          </div>
          <div>
            <label for="exp-driver" class="admin-label">Sopir</label>
            <input
              id="exp-driver"
              v-model="form.driverName"
              type="text"
              class="admin-input"
              maxlength="120"
              :disabled="saving"
              placeholder="Nama sopir"
            />
          </div>
          <div>
            <label for="exp-odometer" class="admin-label">Odometer (km)</label>
            <input
              id="exp-odometer"
              v-model="form.odometer"
              type="number"
              min="0"
              step="1"
              class="admin-input"
              :disabled="saving"
              placeholder="Opsional, mis: 124500"
            />
          </div>
        </div>

        <div>
          <label for="exp-vendor" class="admin-label">SPBU / Bengkel / Toko</label>
          <input
            id="exp-vendor"
            v-model="form.vendor"
            type="text"
            class="admin-input"
            maxlength="160"
            :disabled="saving"
            placeholder="Contoh: SPBU Pertamina Jl. Ahmad Yani / Bengkel Jaya"
          />
        </div>

        <div>
          <label for="exp-desc" class="admin-label">Uraian singkat</label>
          <input
            id="exp-desc"
            v-model="form.description"
            type="text"
            class="admin-input"
            maxlength="300"
            :disabled="saving"
            placeholder="Contoh: Isi solar 80 liter / Ganti oli mesin & filter"
          />
        </div>

        <div>
          <label for="exp-notes" class="admin-label">Catatan tambahan</label>
          <textarea
            id="exp-notes"
            v-model="form.notes"
            rows="2"
            class="admin-input resize-y"
            maxlength="1000"
            :disabled="saving"
            placeholder="Nomor nota, rute perjalanan, atau keterangan lain..."
          />
        </div>

        <p v-if="formError" class="rounded-2xl border border-red-100 bg-red-50 px-4 py-3 text-[13px] font-semibold text-red-700" role="alert">
          {{ formError }}
        </p>
      </form>
      <template #footer>
        <button type="button" class="admin-btn admin-btn--soft" :disabled="saving" @click="closeModal">Batal</button>
        <button type="submit" form="expense-form" class="admin-btn admin-btn--brand" :disabled="saving || !vehicles.length">
          {{ saving ? 'Menyimpan...' : editingId ? 'Simpan Perubahan' : 'Simpan Pengeluaran' }}
        </button>
      </template>
    </AdminModal>

    <AdminConfirm
      :open="!!deleteTarget"
      title="Hapus catatan pengeluaran?"
      :message="`Pengeluaran ${deleteTarget ? `${EXPENSE_CATEGORY_LABELS[deleteTarget.category]} sebesar ${formatRupiah(deleteTarget.amount)} untuk ${deleteTarget.vehiclePlateNumber}` : ''} akan dihapus permanen.`"
      :loading="deleting"
      @cancel="deleteTarget = null"
      @confirm="confirmDelete"
    />
  </div>
</template>
