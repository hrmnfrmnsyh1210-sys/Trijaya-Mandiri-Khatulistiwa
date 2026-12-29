<script setup lang="ts">
import {
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  Truck,
  User,
  Wallet,
} from 'lucide-vue-next'
import { formatRupiah } from '#shared/documents'
import {
  VEHICLE_TYPE_SUGGESTIONS,
  type VehicleRecord,
} from '#shared/expenses'

useHead({ title: 'Armada Kendaraan · Admin Trijaya Mandiri' })
definePageMeta({ layout: 'admin', middleware: 'auth' })

const toast = useAdminToast()

const { data, pending, error, refresh } = await useFetch<VehicleRecord[]>('/api/admin/vehicles', {
  key: 'admin-vehicles-page',
})

const vehicles = computed(() => data.value ?? [])
const search = ref('')
const statusFilter = ref<'all' | 'active' | 'inactive'>('all')

const filtered = computed(() => {
  const term = search.value.trim().toLowerCase()
  return vehicles.value.filter((v) => {
    if (statusFilter.value === 'active' && !v.isActive) return false
    if (statusFilter.value === 'inactive' && v.isActive) return false
    if (!term) return true
    return [v.plateNumber, v.name, v.type, v.driverName, v.notes]
      .filter(Boolean)
      .some((val) => String(val).toLowerCase().includes(term))
  })
})

const activeCount = computed(() => vehicles.value.filter((v) => v.isActive).length)

interface VehicleForm {
  plateNumber: string
  name: string
  type: string
  driverName: string
  notes: string
  isActive: boolean
}

const emptyForm = (): VehicleForm => ({
  plateNumber: '',
  name: '',
  type: '',
  driverName: '',
  notes: '',
  isActive: true,
})

const form = reactive<VehicleForm>(emptyForm())
const editingId = ref<number | null>(null)
const modalOpen = ref(false)
const saving = ref(false)
const formError = ref('')

const openCreate = () => {
  editingId.value = null
  Object.assign(form, emptyForm())
  formError.value = ''
  modalOpen.value = true
}

const openEdit = (v: VehicleRecord) => {
  editingId.value = v.id
  Object.assign(form, {
    plateNumber: v.plateNumber,
    name: v.name,
    type: v.type,
    driverName: v.driverName,
    notes: v.notes,
    isActive: v.isActive,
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
    if (editingId.value) {
      await $fetch(`/api/admin/vehicles/${editingId.value}`, { method: 'PUT', body: { ...form } })
      toast.success('Data kendaraan berhasil diperbarui.')
    } else {
      await $fetch('/api/admin/vehicles', { method: 'POST', body: { ...form } })
      toast.success('Kendaraan baru berhasil ditambahkan.')
    }
    modalOpen.value = false
    await refresh()
  } catch (err) {
    if (isUnauthorizedError(err)) {
      await navigateTo('/admin/login')
      return
    }
    formError.value = getApiErrorMessage(err, 'Gagal menyimpan data kendaraan.')
  } finally {
    saving.value = false
  }
}

const deleteTarget = ref<VehicleRecord | null>(null)
const deleting = ref(false)

const confirmDelete = async () => {
  if (!deleteTarget.value || deleting.value) return
  deleting.value = true
  try {
    await $fetch(`/api/admin/vehicles/${deleteTarget.value.id}`, { method: 'DELETE' })
    toast.success(`Kendaraan ${deleteTarget.value.plateNumber} berhasil dihapus.`)
    deleteTarget.value = null
    await refresh()
  } catch (err) {
    if (isUnauthorizedError(err)) {
      await navigateTo('/admin/login')
      return
    }
    toast.error(getApiErrorMessage(err, 'Gagal menghapus kendaraan.'))
  } finally {
    deleting.value = false
  }
}
</script>

<template>
  <div>
    <AdminPageHeader
      eyebrow="Operasional & Armada"
      title="Armada Kendaraan"
      description="Daftar truk dan kendaraan operasional. Setiap unit terhubung dengan riwayat pengeluaran BBM, servis, ban, dan uang jalan."
    >
      <template #actions>
        <NuxtLink to="/admin/pengeluaran" class="admin-btn admin-btn--soft">
          <Wallet class="h-4 w-4" :stroke-width="2.2" />
          <span>Catat Pengeluaran</span>
        </NuxtLink>
        <button type="button" class="admin-btn admin-btn--soft" :disabled="pending" @click="refresh()">
          <RefreshCw class="h-4 w-4" :class="pending ? 'animate-spin' : ''" :stroke-width="2.2" />
          <span>Muat ulang</span>
        </button>
        <button type="button" class="admin-btn admin-btn--brand" @click="openCreate">
          <Plus class="h-4 w-4" :stroke-width="2.4" />
          <span>Tambah Kendaraan</span>
        </button>
      </template>
    </AdminPageHeader>

    <div v-if="error && !data" class="admin-card flex flex-col items-start gap-3 p-6 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <p class="text-sm font-extrabold text-ink">Gagal memuat daftar kendaraan.</p>
        <p class="mt-1 text-[13px] text-ink-soft">{{ getApiErrorMessage(error, 'Periksa koneksi database lalu coba lagi.') }}</p>
      </div>
      <button type="button" class="admin-btn admin-btn--soft admin-btn--sm" @click="refresh()">Coba lagi</button>
    </div>

    <template v-else>
      <div class="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div class="flex flex-wrap items-center gap-2">
          <p class="mr-2 text-[13px] font-bold text-ink-soft">
            {{ vehicles.length }} unit · {{ activeCount }} aktif
          </p>
          <div class="inline-flex rounded-full border border-black/[0.06] bg-white p-1">
            <button
              v-for="tab in ([
                { id: 'all', label: 'Semua' },
                { id: 'active', label: 'Aktif' },
                { id: 'inactive', label: 'Nonaktif' },
              ] as const)"
              :key="tab.id"
              type="button"
              class="rounded-full px-3 py-1 text-[11.5px] font-extrabold transition"
              :class="statusFilter === tab.id ? 'bg-ink text-white' : 'text-ink-soft hover:text-ink'"
              @click="statusFilter = tab.id"
            >
              {{ tab.label }}
            </button>
          </div>
        </div>

        <label class="relative block w-full sm:w-72">
          <Search class="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-mute" :stroke-width="2.2" />
          <input
            v-model="search"
            type="search"
            class="admin-input !h-10 !rounded-full !pl-10 text-[13px]"
            placeholder="Cari nopol, nama, sopir..."
            aria-label="Cari kendaraan"
          />
        </label>
      </div>

      <div v-if="pending && !data" class="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        <div v-for="n in 3" :key="n" class="admin-card h-44 animate-pulse bg-white/70" />
      </div>

      <div v-else-if="!filtered.length" class="admin-card flex flex-col items-center px-6 py-14 text-center">
        <span class="flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-soft text-brand">
          <Truck class="h-6 w-6" :stroke-width="2" />
        </span>
        <h2 class="mt-4 font-display text-[19px] font-extrabold tracking-[-0.03em] text-ink">
          {{ vehicles.length ? 'Tidak ada kendaraan yang cocok' : 'Belum ada kendaraan terdaftar' }}
        </h2>
        <p class="mt-1.5 max-w-sm text-[13px] leading-relaxed text-ink-soft">
          {{ vehicles.length ? 'Coba ubah filter atau kata kunci pencarian.' : 'Tambahkan unit truk pertama untuk mulai mencatat pengeluaran kendaraan.' }}
        </p>
        <button v-if="!vehicles.length" type="button" class="admin-btn admin-btn--brand mt-5" @click="openCreate">
          <Plus class="h-4 w-4" :stroke-width="2.2" />
          <span>Tambah Kendaraan</span>
        </button>
      </div>

      <div v-else class="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        <article
          v-for="v in filtered"
          :key="v.id"
          class="admin-card flex flex-col p-5 transition-opacity"
          :class="!v.isActive ? 'opacity-75' : ''"
        >
          <div class="flex items-start justify-between gap-3">
            <span class="inline-flex items-center rounded-xl border border-ink/15 bg-ink px-3 py-1.5 font-display text-[13px] font-extrabold tracking-[0.06em] text-white shadow-sm">
              {{ v.plateNumber }}
            </span>
            <span
              class="admin-badge"
              :class="v.isActive ? 'bg-[#e8f3e6] text-[#3f6b3a]' : 'bg-black/[0.06] text-ink-soft'"
            >
              {{ v.isActive ? 'Aktif' : 'Nonaktif' }}
            </span>
          </div>

          <h2 class="mt-3.5 font-display text-[17px] font-extrabold tracking-[-0.02em] text-ink">
            {{ v.name }}
          </h2>
          <p v-if="v.type" class="mt-0.5 text-[12.5px] font-semibold text-ink-soft">
            {{ v.type }}
          </p>

          <p v-if="v.driverName" class="mt-3 inline-flex items-center gap-1.5 text-[12.5px] font-medium text-ink-soft">
            <User class="h-3.5 w-3.5 text-ink-mute" :stroke-width="2.2" />
            <span>Sopir utama: <strong class="font-bold text-ink">{{ v.driverName }}</strong></span>
          </p>

          <div class="mt-4 rounded-2xl bg-cream px-4 py-3">
            <p class="text-[10.5px] font-extrabold uppercase tracking-[0.14em] text-ink-mute">Total Pengeluaran</p>
            <div class="mt-1 flex items-baseline justify-between gap-2">
              <p class="font-display text-[18px] font-extrabold tracking-[-0.02em] text-ink">
                {{ formatRupiah(v.totalExpense) }}
              </p>
              <span class="text-[11.5px] font-bold text-ink-soft">
                {{ v.expenseCount }} catatan
              </span>
            </div>
          </div>

          <p v-if="v.notes" class="mt-3 line-clamp-2 text-[12px] leading-relaxed text-ink-soft">
            {{ v.notes }}
          </p>

          <div class="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-black/[0.06] pt-4">
            <NuxtLink
              :to="{ path: '/admin/pengeluaran', query: { vehicleId: String(v.id) } }"
              class="admin-btn admin-btn--soft admin-btn--sm !px-3"
            >
              <Wallet class="h-3.5 w-3.5" :stroke-width="2.3" /> Riwayat
            </NuxtLink>
            <div class="flex items-center gap-1.5">
              <button type="button" class="admin-btn admin-btn--soft admin-btn--sm !px-3" @click="openEdit(v)">
                <Pencil class="h-3.5 w-3.5" :stroke-width="2.3" /> Edit
              </button>
              <button type="button" class="admin-btn admin-btn--danger admin-btn--sm !px-3" @click="deleteTarget = v">
                <Trash2 class="h-3.5 w-3.5" :stroke-width="2.3" /> Hapus
              </button>
            </div>
          </div>
        </article>
      </div>
    </template>

    <AdminModal
      :open="modalOpen"
      :title="editingId ? 'Edit Kendaraan' : 'Tambah Kendaraan'"
      description="Simpan data armada untuk memudahkan pencatatan pengeluaran."
      size="md"
      @close="closeModal"
    >
      <form id="vehicle-form" class="space-y-4" @submit.prevent="save">
        <div class="grid gap-4 sm:grid-cols-2">
          <div>
            <label for="veh-plate" class="admin-label">Nomor polisi *</label>
            <input
              id="veh-plate"
              v-model="form.plateNumber"
              type="text"
              class="admin-input uppercase"
              maxlength="24"
              required
              :disabled="saving"
              placeholder="KB 1234 XX"
            />
          </div>
          <div>
            <label for="veh-type" class="admin-label">Jenis armada</label>
            <input
              id="veh-type"
              v-model="form.type"
              type="text"
              list="vehicle-type-list"
              class="admin-input"
              maxlength="60"
              :disabled="saving"
              placeholder="Tronton / CDD / Trailer"
            />
            <datalist id="vehicle-type-list">
              <option v-for="t in VEHICLE_TYPE_SUGGESTIONS" :key="t" :value="t" />
            </datalist>
          </div>
        </div>

        <div>
          <label for="veh-name" class="admin-label">Nama / kode kendaraan *</label>
          <input
            id="veh-name"
            v-model="form.name"
            type="text"
            class="admin-input"
            maxlength="120"
            required
            :disabled="saving"
            placeholder="Contoh: Hino 500 Tronton #01"
          />
        </div>

        <div>
          <label for="veh-driver" class="admin-label">Sopir utama (opsional)</label>
          <input
            id="veh-driver"
            v-model="form.driverName"
            type="text"
            class="admin-input"
            maxlength="120"
            :disabled="saving"
            placeholder="Otomatis terisi saat mencatat pengeluaran"
          />
        </div>

        <div>
          <label for="veh-notes" class="admin-label">Catatan (opsional)</label>
          <textarea
            id="veh-notes"
            v-model="form.notes"
            rows="2"
            class="admin-input resize-y"
            maxlength="1000"
            :disabled="saving"
            placeholder="Info pajak/KIR, kapasitas muatan, atau catatan unit..."
          />
        </div>

        <label class="flex cursor-pointer items-center gap-3 rounded-2xl bg-cream px-4 py-3">
          <input
            v-model="form.isActive"
            type="checkbox"
            class="h-4 w-4 rounded border-black/20 accent-brand"
            :disabled="saving"
          />
          <span class="text-[13px] font-bold text-ink">Unit aktif beroperasi</span>
        </label>

        <p v-if="formError" class="rounded-2xl border border-red-100 bg-red-50 px-4 py-3 text-[13px] font-semibold text-red-700" role="alert">
          {{ formError }}
        </p>
      </form>
      <template #footer>
        <button type="button" class="admin-btn admin-btn--soft" :disabled="saving" @click="closeModal">Batal</button>
        <button type="submit" form="vehicle-form" class="admin-btn admin-btn--brand" :disabled="saving">
          {{ saving ? 'Menyimpan...' : editingId ? 'Simpan Perubahan' : 'Simpan Kendaraan' }}
        </button>
      </template>
    </AdminModal>

    <AdminConfirm
      :open="!!deleteTarget"
      title="Hapus kendaraan?"
      :message="`Unit ${deleteTarget?.plateNumber || ''} (${deleteTarget?.name || ''}) akan dihapus dari daftar armada. Jika sudah memiliki catatan pengeluaran, penghapusan akan diblokir.`"
      :loading="deleting"
      @cancel="deleteTarget = null"
      @confirm="confirmDelete"
    />
  </div>
</template>
