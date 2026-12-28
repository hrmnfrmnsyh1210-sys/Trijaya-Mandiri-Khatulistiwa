<script setup lang="ts">
import {
  Camera,
  CheckCircle2,
  Clock,
  ExternalLink,
  ImagePlus,
  Loader2,
  Package,
  Pencil,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Trash2,
  Truck,
  UploadCloud,
  User,
  Wallet,
  X,
} from 'lucide-vue-next'
import { formatDateId, formatRupiah, todayIso } from '#shared/documents'
import { currentMonthIso, type VehicleRecord } from '#shared/expenses'
import {
  WAGE_STATUS_BADGE_CLASSES,
  WAGE_STATUS_LABELS,
  WAGE_STATUSES,
  type DriverLoadListResponse,
  type DriverLoadPhotoRecord,
  type DriverLoadRecord,
  type WageStatus,
} from '#shared/loads'
import type { ProofJobRecord } from '#shared/proofs'

useHead({ title: 'Muatan & Gaji Supir · Admin Trijaya Mandiri' })
definePageMeta({ layout: 'admin', middleware: 'auth' })

const toast = useAdminToast()

const filterMonth = ref(currentMonthIso())
const filterVehicleId = ref('')
const filterWageStatus = ref('')
const filterDriver = ref('')
const search = ref('')

const queryParams = computed(() => {
  const params: Record<string, string> = {}
  if (filterMonth.value) params.month = filterMonth.value
  if (filterVehicleId.value) params.vehicleId = filterVehicleId.value
  if (filterWageStatus.value) params.wageStatus = filterWageStatus.value
  if (filterDriver.value) params.driverName = filterDriver.value
  if (search.value.trim()) params.search = search.value.trim()
  return params
})

const [loadsRes, vehiclesRes, proofsRes] = await Promise.all([
  useFetch<DriverLoadListResponse>('/api/admin/loads', {
    key: 'admin-loads-page',
    query: queryParams,
  }),
  useFetch<VehicleRecord[]>('/api/admin/vehicles', {
    key: 'admin-loads-vehicles',
  }),
  useFetch<ProofJobRecord[]>('/api/admin/proofs', {
    key: 'admin-loads-proofs',
  }),
])

const { data, pending, error, refresh } = loadsRes
const vehicles = computed(() => vehiclesRes.data.value ?? [])
const proofJobs = computed(() => proofsRes.data.value ?? [])
const items = computed(() => data.value?.items ?? [])
const summary = computed(() => data.value?.summary ?? {
  totalLoads: 0,
  totalDriverWage: 0,
  paidWage: 0,
  unpaidWage: 0,
  totalRoadMoney: 0,
  byDriver: [],
})

const hasActiveFilter = computed(
  () => Boolean(
    filterMonth.value
    || filterVehicleId.value
    || filterWageStatus.value
    || filterDriver.value
    || search.value.trim(),
  ),
)

const resetFilters = () => {
  filterMonth.value = ''
  filterVehicleId.value = ''
  filterWageStatus.value = ''
  filterDriver.value = ''
  search.value = ''
}

const reloadAll = async () => {
  await Promise.all([refresh(), vehiclesRes.refresh(), proofsRes.refresh()])
}

/* ---------------- Kompresi Gambar Client-Side ---------------- */
const compressImage = (file: File): Promise<{ blob: Blob; fileName: string; previewUrl: string }> =>
  new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error(`File "${file.name}" bukan gambar.`))
      return
    }
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      URL.revokeObjectURL(url)
      const maxWidth = 1400
      const scale = img.width > maxWidth ? maxWidth / img.width : 1
      const width = Math.round(img.width * scale)
      const height = Math.round(img.height * scale)

      const canvas = document.createElement('canvas')
      canvas.width = width
      canvas.height = height
      const ctx = canvas.getContext('2d')
      if (!ctx) {
        reject(new Error('Canvas tidak tersedia di browser ini.'))
        return
      }
      ctx.drawImage(img, 0, 0, width, height)
      canvas.toBlob(
        (blob) => {
          if (!blob) {
            reject(new Error(`Gagal memproses gambar "${file.name}".`))
            return
          }
          const cleanName = file.name.replace(/\.[^.]+$/, '') || 'bukti-kontainer'
          resolve({
            blob,
            fileName: `${cleanName}.jpg`,
            previewUrl: URL.createObjectURL(blob),
          })
        },
        'image/jpeg',
        0.84,
      )
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error(`Gagal membaca gambar "${file.name}".`))
    }
    img.src = url
  })

/* ---------------- Form Tambah / Edit ---------------- */
interface QueuedPhoto {
  id: string
  blob: Blob
  fileName: string
  previewUrl: string
}

interface LoadForm {
  loadDate: string
  vehicleId: string
  driverName: string
  containerNo: string
  customerName: string
  origin: string
  destination: string
  cargoDesc: string
  driverWage: string
  roadMoney: string
  wageStatus: WageStatus
  paidDate: string
  proofJobId: string
  notes: string
}

const emptyForm = (): LoadForm => ({
  loadDate: todayIso(),
  vehicleId: '',
  driverName: '',
  containerNo: '',
  customerName: '',
  origin: '',
  destination: '',
  cargoDesc: '',
  driverWage: '',
  roadMoney: '',
  wageStatus: 'belum_dibayar',
  paidDate: '',
  proofJobId: '',
  notes: '',
})

const form = reactive<LoadForm>(emptyForm())
const editingId = ref<number | null>(null)
const editingPhotos = ref<DriverLoadPhotoRecord[]>([])
const queuedPhotos = ref<QueuedPhoto[]>([])
const modalOpen = ref(false)
const saving = ref(false)
const formError = ref('')
const isDraggingForm = ref(false)
const processingFormFiles = ref(false)
const formFileInput = ref<HTMLInputElement | null>(null)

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

const clearQueuedPhotos = () => {
  for (const item of queuedPhotos.value) {
    URL.revokeObjectURL(item.previewUrl)
  }
  queuedPhotos.value = []
}

const removeQueuedPhoto = (id: string) => {
  const idx = queuedPhotos.value.findIndex((p) => p.id === id)
  if (idx !== -1) {
    URL.revokeObjectURL(queuedPhotos.value[idx]!.previewUrl)
    queuedPhotos.value.splice(idx, 1)
  }
}

const addFilesToQueue = async (fileList: FileList | File[]) => {
  const files = Array.from(fileList).filter((f) => f.type.startsWith('image/'))
  if (!files.length) {
    toast.error('Pilih atau seret file gambar (JPG, PNG, WebP).')
    return
  }
  processingFormFiles.value = true
  try {
    for (const file of files) {
      const processed = await compressImage(file)
      queuedPhotos.value.push({
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        ...processed,
      })
    }
  } catch (err) {
    toast.error(err instanceof Error ? err.message : 'Gagal memproses gambar.')
  } finally {
    processingFormFiles.value = false
    if (formFileInput.value) formFileInput.value.value = ''
  }
}

const onFormDrop = async (e: DragEvent) => {
  isDraggingForm.value = false
  if (e.dataTransfer?.files?.length) {
    await addFilesToQueue(e.dataTransfer.files)
  }
}

const onFormFileChange = async (e: Event) => {
  const input = e.target as HTMLInputElement
  if (input.files?.length) {
    await addFilesToQueue(input.files)
  }
}

const openCreate = () => {
  editingId.value = null
  editingPhotos.value = []
  clearQueuedPhotos()
  lastAutoDriver.value = ''
  Object.assign(form, emptyForm())
  formError.value = ''
  modalOpen.value = true
}

const openEdit = (item: DriverLoadRecord) => {
  editingId.value = item.id
  editingPhotos.value = [...item.photos]
  clearQueuedPhotos()
  Object.assign(form, {
    loadDate: item.loadDate,
    vehicleId: item.vehicleId ? String(item.vehicleId) : '',
    driverName: item.driverName,
    containerNo: item.containerNo,
    customerName: item.customerName,
    origin: item.origin,
    destination: item.destination,
    cargoDesc: item.cargoDesc,
    driverWage: String(item.driverWage),
    roadMoney: item.roadMoney ? String(item.roadMoney) : '',
    wageStatus: item.wageStatus,
    paidDate: item.paidDate,
    proofJobId: item.proofJobId ? String(item.proofJobId) : '',
    notes: item.notes,
  })
  formError.value = ''
  modalOpen.value = true
}

const closeModal = () => {
  if (saving.value) return
  clearQueuedPhotos()
  modalOpen.value = false
}

const uploadQueuedToLoad = async (loadId: number, photos: QueuedPhoto[]) => {
  if (!photos.length) return
  const fd = new FormData()
  for (const photo of photos) {
    fd.append('photos', photo.blob, photo.fileName)
  }
  await $fetch(`/api/admin/loads/${loadId}/photos`, {
    method: 'POST',
    body: fd,
  })
}

const save = async () => {
  if (saving.value) return
  saving.value = true
  formError.value = ''
  try {
    const payload = {
      loadDate: form.loadDate,
      vehicleId: form.vehicleId ? Number(form.vehicleId) : null,
      driverName: form.driverName,
      containerNo: form.containerNo,
      customerName: form.customerName,
      origin: form.origin,
      destination: form.destination,
      cargoDesc: form.cargoDesc,
      driverWage: form.driverWage ? Number(form.driverWage) : 0,
      roadMoney: form.roadMoney ? Number(form.roadMoney) : 0,
      wageStatus: form.wageStatus,
      paidDate: form.paidDate,
      proofJobId: form.proofJobId ? Number(form.proofJobId) : null,
      notes: form.notes,
    }

    let savedId = editingId.value
    if (editingId.value) {
      await $fetch(`/api/admin/loads/${editingId.value}`, { method: 'PUT', body: payload })
    } else {
      const created = await $fetch<DriverLoadRecord>('/api/admin/loads', { method: 'POST', body: payload })
      savedId = created.id
    }

    if (savedId && queuedPhotos.value.length) {
      await uploadQueuedToLoad(savedId, queuedPhotos.value)
    }

    toast.success(editingId.value ? 'Data muatan & gaji supir diperbarui.' : 'Data muatan & gaji supir berhasil disimpan.')
    clearQueuedPhotos()
    modalOpen.value = false
    await reloadAll()
  } catch (err) {
    if (isUnauthorizedError(err)) {
      await navigateTo('/admin/login')
      return
    }
    formError.value = getApiErrorMessage(err, 'Gagal menyimpan data muatan & gaji supir.')
  } finally {
    saving.value = false
  }
}

/* ---------------- Toggle Status Gaji ---------------- */
const togglingId = ref<number | null>(null)
const toggleWageStatus = async (item: DriverLoadRecord) => {
  if (togglingId.value === item.id) return
  togglingId.value = item.id
  const nextStatus: WageStatus = item.wageStatus === 'dibayar' ? 'belum_dibayar' : 'dibayar'
  try {
    await $fetch(`/api/admin/loads/${item.id}`, {
      method: 'PATCH',
      body: {
        wageStatus: nextStatus,
        paidDate: nextStatus === 'dibayar' ? todayIso() : '',
      },
    })
    toast.success(nextStatus === 'dibayar' ? `Gaji ${item.driverName} ditandai sudah dibayar.` : `Status gaji ${item.driverName} diubah menjadi belum dibayar.`)
    await refresh()
  } catch (err) {
    toast.error(getApiErrorMessage(err, 'Gagal memperbarui status gaji.'))
  } finally {
    togglingId.value = null
  }
}

/* ---------------- Modal Galeri & Drag-and-Drop Bukti Kontainer ---------------- */
const galleryLoad = ref<DriverLoadRecord | null>(null)
const isDraggingGallery = ref(false)
const uploadingGallery = ref(false)
const galleryFileInput = ref<HTMLInputElement | null>(null)

const linkedProofJob = computed(() => {
  if (!galleryLoad.value?.proofJobId) return null
  return proofJobs.value.find((j) => j.id === galleryLoad.value!.proofJobId) || null
})

const uploadFilesToGallery = async (fileList: FileList | File[]) => {
  if (!galleryLoad.value || uploadingGallery.value) return
  const files = Array.from(fileList).filter((f) => f.type.startsWith('image/'))
  if (!files.length) {
    toast.error('Pilih atau seret file gambar (JPG, PNG, WebP).')
    return
  }

  uploadingGallery.value = true
  try {
    const fd = new FormData()
    for (const file of files) {
      const processed = await compressImage(file)
      fd.append('photos', processed.blob, processed.fileName)
      URL.revokeObjectURL(processed.previewUrl)
    }

    await $fetch(`/api/admin/loads/${galleryLoad.value.id}/photos`, {
      method: 'POST',
      body: fd,
    })

    toast.success(`${files.length} foto bukti kontainer berhasil diunggah.`)
    await refresh()
    galleryLoad.value = items.value.find((i) => i.id === galleryLoad.value!.id) || null
  } catch (err) {
    toast.error(getApiErrorMessage(err, 'Gagal mengunggah foto bukti kontainer.'))
  } finally {
    uploadingGallery.value = false
    if (galleryFileInput.value) galleryFileInput.value.value = ''
  }
}

const onGalleryDrop = async (e: DragEvent) => {
  isDraggingGallery.value = false
  if (e.dataTransfer?.files?.length) {
    await uploadFilesToGallery(e.dataTransfer.files)
  }
}

const onGalleryFileChange = async (e: Event) => {
  const input = e.target as HTMLInputElement
  if (input.files?.length) {
    await uploadFilesToGallery(input.files)
  }
}

/* ---------------- Hapus Foto & Hapus Data Muatan ---------------- */
const deletePhotoTarget = ref<DriverLoadPhotoRecord | null>(null)
const deletingPhoto = ref(false)

const confirmDeletePhoto = async () => {
  if (!deletePhotoTarget.value || deletingPhoto.value) return
  deletingPhoto.value = true
  try {
    const targetId = deletePhotoTarget.value.id
    await $fetch(`/api/admin/loads/photos/${targetId}`, { method: 'DELETE' })
    toast.success('Foto bukti kontainer berhasil dihapus.')
    editingPhotos.value = editingPhotos.value.filter((p) => p.id !== targetId)
    deletePhotoTarget.value = null
    await refresh()
    if (galleryLoad.value) {
      galleryLoad.value = items.value.find((i) => i.id === galleryLoad.value!.id) || null
    }
  } catch (err) {
    toast.error(getApiErrorMessage(err, 'Gagal menghapus foto.'))
  } finally {
    deletingPhoto.value = false
  }
}

const deleteTarget = ref<DriverLoadRecord | null>(null)
const deleting = ref(false)

const confirmDelete = async () => {
  if (!deleteTarget.value || deleting.value) return
  deleting.value = true
  try {
    await $fetch(`/api/admin/loads/${deleteTarget.value.id}`, { method: 'DELETE' })
    toast.success('Catatan muatan & gaji supir berhasil dihapus.')
    deleteTarget.value = null
    await refresh()
  } catch (err) {
    toast.error(getApiErrorMessage(err, 'Gagal menghapus data muatan.'))
  } finally {
    deleting.value = false
  }
}
</script>

<template>
  <div>
    <AdminPageHeader
      eyebrow="Operasional & Armada"
      title="Muatan & Gaji Supir"
      description="Catat muatan kontainer, uang jalan, dan gaji supir. Unggah foto bukti kontainer dengan mudah menggunakan drag & drop."
    >
      <template #actions>
        <NuxtLink to="/admin/bukti-kontainer" class="admin-btn admin-btn--soft">
          <Camera class="h-4 w-4" :stroke-width="2.2" />
          <span>Link Upload Sopir</span>
        </NuxtLink>
        <button type="button" class="admin-btn admin-btn--soft" :disabled="pending" @click="reloadAll()">
          <RefreshCw class="h-4 w-4" :class="pending ? 'animate-spin' : ''" :stroke-width="2.2" />
          <span>Muat ulang</span>
        </button>
        <button type="button" class="admin-btn admin-btn--brand" @click="openCreate">
          <Plus class="h-4 w-4" :stroke-width="2.4" />
          <span>Tambah Muatan</span>
        </button>
      </template>
    </AdminPageHeader>

    <div v-if="error && !data" class="admin-card flex flex-col items-start gap-3 p-6 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <p class="text-sm font-extrabold text-ink">Gagal memuat data muatan &amp; gaji supir.</p>
        <p class="mt-1 text-[13px] text-ink-soft">{{ getApiErrorMessage(error, 'Periksa koneksi database lalu coba lagi.') }}</p>
      </div>
      <button type="button" class="admin-btn admin-btn--soft admin-btn--sm" @click="reloadAll()">Coba lagi</button>
    </div>

    <template v-else>
      <!-- Ringkasan KPI -->
      <div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div class="admin-card p-5">
          <div class="flex items-center justify-between">
            <p class="text-[10.5px] font-extrabold uppercase tracking-[0.14em] text-ink-mute">Total Muatan</p>
            <span class="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-soft text-brand">
              <Package class="h-4 w-4" :stroke-width="2.2" />
            </span>
          </div>
          <p class="mt-3 font-display text-[24px] font-extrabold tracking-[-0.03em] text-ink">
            {{ summary.totalLoads }} trip
          </p>
          <p class="mt-1 text-[12px] text-ink-soft">Uang jalan: {{ formatRupiah(summary.totalRoadMoney) }}</p>
        </div>

        <div class="admin-card p-5">
          <div class="flex items-center justify-between">
            <p class="text-[10.5px] font-extrabold uppercase tracking-[0.14em] text-ink-mute">Total Gaji Supir</p>
            <span class="flex h-9 w-9 items-center justify-center rounded-xl bg-ink text-white">
              <Wallet class="h-4 w-4" :stroke-width="2.2" />
            </span>
          </div>
          <p class="mt-3 font-display text-[24px] font-extrabold tracking-[-0.03em] text-ink">
            {{ formatRupiah(summary.totalDriverWage) }}
          </p>
          <p class="mt-1 text-[12px] text-ink-soft">{{ summary.byDriver.length }} supir tercatat</p>
        </div>

        <div class="admin-card p-5">
          <div class="flex items-center justify-between">
            <p class="text-[10.5px] font-extrabold uppercase tracking-[0.14em] text-ink-mute">Belum Dibayar</p>
            <span class="flex h-9 w-9 items-center justify-center rounded-xl bg-[#fff1d6] text-[#9a5b00]">
              <Clock class="h-4 w-4" :stroke-width="2.2" />
            </span>
          </div>
          <p class="mt-3 font-display text-[24px] font-extrabold tracking-[-0.03em] text-[#9a5b00]">
            {{ formatRupiah(summary.unpaidWage) }}
          </p>
          <p class="mt-1 text-[12px] text-ink-soft">Menunggu pelunasan gaji</p>
        </div>

        <div class="admin-card p-5">
          <div class="flex items-center justify-between">
            <p class="text-[10.5px] font-extrabold uppercase tracking-[0.14em] text-ink-mute">Sudah Dibayar</p>
            <span class="flex h-9 w-9 items-center justify-center rounded-xl bg-[#e8f3e6] text-[#3f6b3a]">
              <CheckCircle2 class="h-4 w-4" :stroke-width="2.2" />
            </span>
          </div>
          <p class="mt-3 font-display text-[24px] font-extrabold tracking-[-0.03em] text-[#3f6b3a]">
            {{ formatRupiah(summary.paidWage) }}
          </p>
          <p class="mt-1 text-[12px] text-ink-soft">Gaji supir lunas</p>
        </div>
      </div>

      <!-- Rekap Gaji per Supir -->
      <section v-if="summary.byDriver.length" class="admin-card mt-5 p-5">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <h2 class="font-display text-[15px] font-extrabold tracking-[-0.02em] text-ink">
            Rekap Gaji per Supir
          </h2>
          <p class="text-[12px] font-semibold text-ink-mute">
            Klik nama supir untuk memfilter daftar
          </p>
        </div>
        <div class="mt-3 flex flex-wrap gap-2">
          <button
            v-for="drv in summary.byDriver"
            :key="drv.driverName"
            type="button"
            class="inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-[12px] font-bold transition"
            :class="
              filterDriver.toLowerCase() === drv.driverName.toLowerCase()
                ? 'border-ink bg-ink text-white'
                : 'border-black/[0.06] bg-cream text-ink hover:border-brand/30 hover:bg-white'
            "
            @click="filterDriver = filterDriver.toLowerCase() === drv.driverName.toLowerCase() ? '' : drv.driverName"
          >
            <User class="h-3.5 w-3.5" :class="filterDriver.toLowerCase() === drv.driverName.toLowerCase() ? 'text-brand' : 'text-ink-mute'" />
            <span>{{ drv.driverName }} ({{ drv.loadCount }}x)</span>
            <span :class="filterDriver.toLowerCase() === drv.driverName.toLowerCase() ? 'text-white/80' : 'text-ink-soft'">
              {{ formatRupiah(drv.totalWage) }}
            </span>
            <span
              v-if="drv.unpaidWage > 0"
              class="rounded-full px-1.5 py-0.5 text-[10px] font-extrabold"
              :class="filterDriver.toLowerCase() === drv.driverName.toLowerCase() ? 'bg-[#fff1d6] text-[#9a5b00]' : 'bg-[#fff1d6] text-[#9a5b00]'"
            >
              Sisa {{ formatRupiah(drv.unpaidWage) }}
            </span>
          </button>
        </div>
      </section>

      <!-- Filter -->
      <section class="admin-card mt-5 p-4 sm:p-5">
        <div class="grid gap-3 md:grid-cols-2 xl:grid-cols-[170px_1fr_190px_1.2fr_auto]">
          <div>
            <label for="load-filter-month" class="admin-label">Bulan</label>
            <input id="load-filter-month" v-model="filterMonth" type="month" class="admin-input !h-10 text-[13px]" />
          </div>
          <div>
            <label for="load-filter-veh" class="admin-label">Armada</label>
            <select id="load-filter-veh" v-model="filterVehicleId" class="admin-input !h-10 text-[13px]">
              <option value="">Semua armada</option>
              <option v-for="v in vehicles" :key="v.id" :value="String(v.id)">
                {{ v.plateNumber }} — {{ v.name }}
              </option>
            </select>
          </div>
          <div>
            <label for="load-filter-status" class="admin-label">Status Gaji</label>
            <select id="load-filter-status" v-model="filterWageStatus" class="admin-input !h-10 text-[13px]">
              <option value="">Semua status</option>
              <option v-for="st in WAGE_STATUSES" :key="st" :value="st">
                {{ WAGE_STATUS_LABELS[st] }}
              </option>
            </select>
          </div>
          <div>
            <label for="load-filter-search" class="admin-label">Cari</label>
            <div class="relative">
              <Search class="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-mute" :stroke-width="2.2" />
              <input
                id="load-filter-search"
                v-model="search"
                type="search"
                class="admin-input !h-10 !pl-10 text-[13px]"
                placeholder="Supir, kontainer, pelanggan, rute..."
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
          </div>
        </div>
      </section>

      <!-- Loading -->
      <div v-if="pending && !data" class="mt-5 space-y-3">
        <div v-for="n in 4" :key="n" class="admin-card h-16 animate-pulse bg-white/70" />
      </div>

      <!-- Empty -->
      <div v-else-if="!items.length" class="admin-card mt-5 flex flex-col items-center px-6 py-14 text-center">
        <span class="flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-soft text-brand">
          <Package class="h-6 w-6" :stroke-width="2" />
        </span>
        <h2 class="mt-4 font-display text-[19px] font-extrabold tracking-[-0.03em] text-ink">
          Belum ada catatan muatan &amp; gaji supir
        </h2>
        <p class="mt-1.5 max-w-sm text-[13px] leading-relaxed text-ink-soft">
          {{ hasActiveFilter ? 'Tidak ada data yang cocok dengan filter saat ini.' : 'Tambahkan muatan kontainer pertama beserta gaji supir dan foto buktinya.' }}
        </p>
        <div class="mt-5 flex flex-wrap justify-center gap-2">
          <button v-if="hasActiveFilter" type="button" class="admin-btn admin-btn--soft" @click="resetFilters">
            Lihat Semua Bulan
          </button>
          <button type="button" class="admin-btn admin-btn--brand" @click="openCreate">
            <Plus class="h-4 w-4" :stroke-width="2.2" />
            <span>Tambah Muatan</span>
          </button>
        </div>
      </div>

      <!-- Table Desktop & Cards Mobile -->
      <section v-else class="admin-card mt-5 overflow-hidden">
        <!-- Desktop Table -->
        <div class="hidden overflow-x-auto lg:block">
          <table class="w-full text-left text-[13px]">
            <thead>
              <tr class="border-b border-black/[0.06] bg-[#f7faf7] text-[10.5px] font-extrabold uppercase tracking-[0.14em] text-ink-mute">
                <th class="px-5 py-3.5">Tanggal &amp; Armada</th>
                <th class="px-5 py-3.5">Supir</th>
                <th class="px-5 py-3.5">Kontainer &amp; Muatan</th>
                <th class="px-5 py-3.5">Bukti Foto</th>
                <th class="px-5 py-3.5 text-right">Gaji Supir</th>
                <th class="px-5 py-3.5">Status Gaji</th>
                <th class="px-5 py-3.5 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-black/[0.05]">
              <tr v-for="item in items" :key="item.id" class="transition-colors hover:bg-[#f7faf7]">
                <td class="whitespace-nowrap px-5 py-4">
                  <p class="font-bold text-ink">{{ formatDateId(item.loadDate) }}</p>
                  <span
                    v-if="item.vehiclePlateNumber"
                    class="mt-1 inline-flex rounded-lg bg-ink px-2 py-0.5 font-display text-[11px] font-extrabold tracking-[0.04em] text-white"
                  >
                    {{ item.vehiclePlateNumber }}
                  </span>
                </td>
                <td class="whitespace-nowrap px-5 py-4">
                  <p class="font-extrabold text-ink">{{ item.driverName }}</p>
                  <p v-if="item.roadMoney > 0" class="mt-0.5 text-[11.5px] text-ink-mute">
                    Uang jalan: {{ formatRupiah(item.roadMoney) }}
                  </p>
                </td>
                <td class="max-w-[260px] px-5 py-4">
                  <p v-if="item.containerNo" class="font-display text-[13px] font-extrabold text-ink">
                    {{ item.containerNo }}
                  </p>
                  <p v-if="item.cargoDesc" class="text-[12.5px] font-semibold text-ink-soft">{{ item.cargoDesc }}</p>
                  <p v-if="item.customerName || item.origin || item.destination" class="mt-0.5 text-[11.5px] text-ink-mute">
                    {{ [item.customerName, (item.origin || item.destination) ? `${item.origin || '-'} → ${item.destination || '-'}` : ''].filter(Boolean).join(' · ') }}
                  </p>
                </td>
                <td class="whitespace-nowrap px-5 py-4">
                  <button
                    type="button"
                    class="inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11.5px] font-extrabold transition"
                    :class="
                      item.photoCount > 0 || item.proofJobId
                        ? 'border-brand/30 bg-brand-soft text-brand-dark hover:bg-brand hover:text-white'
                        : 'border-black/10 bg-cream text-ink-soft hover:border-brand/30 hover:text-ink'
                    "
                    @click="galleryLoad = item"
                  >
                    <Camera class="h-3.5 w-3.5" />
                    <span>
                      {{ item.photoCount > 0 ? `${item.photoCount} foto` : 'Upload Bukti' }}
                    </span>
                  </button>
                </td>
                <td class="whitespace-nowrap px-5 py-4 text-right font-display text-[15px] font-extrabold text-ink">
                  {{ formatRupiah(item.driverWage) }}
                </td>
                <td class="whitespace-nowrap px-5 py-4">
                  <button
                    type="button"
                    class="admin-badge cursor-pointer transition hover:opacity-80"
                    :class="WAGE_STATUS_BADGE_CLASSES[item.wageStatus]"
                    :disabled="togglingId === item.id"
                    title="Klik untuk ubah status pembayaran gaji"
                    @click="toggleWageStatus(item)"
                  >
                    {{ WAGE_STATUS_LABELS[item.wageStatus] }}
                  </button>
                  <p v-if="item.wageStatus === 'dibayar' && item.paidDate" class="mt-1 text-[10.5px] text-ink-mute">
                    {{ formatDateId(item.paidDate) }}
                  </p>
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

        <!-- Mobile Cards -->
        <ul class="divide-y divide-black/[0.06] lg:hidden">
          <li v-for="item in items" :key="item.id" class="p-4">
            <div class="flex items-start justify-between gap-2">
              <div>
                <p class="font-extrabold text-ink">{{ item.driverName }}</p>
                <p class="text-[12px] text-ink-soft">
                  {{ formatDateId(item.loadDate) }}{{ item.vehiclePlateNumber ? ` · ${item.vehiclePlateNumber}` : '' }}
                </p>
              </div>
              <button
                type="button"
                class="admin-badge shrink-0"
                :class="WAGE_STATUS_BADGE_CLASSES[item.wageStatus]"
                :disabled="togglingId === item.id"
                @click="toggleWageStatus(item)"
              >
                {{ WAGE_STATUS_LABELS[item.wageStatus] }}
              </button>
            </div>

            <div class="mt-2.5 space-y-1 text-[12.5px]">
              <p v-if="item.containerNo" class="font-display font-extrabold text-ink">
                Kontainer: {{ item.containerNo }}
              </p>
              <p v-if="item.cargoDesc" class="text-ink-soft">{{ item.cargoDesc }}</p>
              <p v-if="item.customerName || item.origin || item.destination" class="text-[12px] text-ink-mute">
                {{ [item.customerName, (item.origin || item.destination) ? `${item.origin || '-'} → ${item.destination || '-'}` : ''].filter(Boolean).join(' · ') }}
              </p>
            </div>

            <div class="mt-3 flex items-center justify-between rounded-xl bg-cream px-3 py-2 text-[12.5px]">
              <span class="font-semibold text-ink-soft">Gaji Supir</span>
              <span class="font-display text-[15px] font-extrabold text-ink">{{ formatRupiah(item.driverWage) }}</span>
            </div>

            <div class="mt-3 flex flex-wrap items-center justify-between gap-2">
              <button type="button" class="admin-btn admin-btn--soft admin-btn--sm" @click="galleryLoad = item">
                <Camera class="h-3.5 w-3.5 text-brand" />
                <span>{{ item.photoCount > 0 ? `Bukti (${item.photoCount})` : 'Upload Bukti' }}</span>
              </button>
              <div class="flex items-center gap-2">
                <button type="button" class="admin-btn admin-btn--soft admin-btn--sm" @click="openEdit(item)">
                  <Pencil class="h-3.5 w-3.5" /> Edit
                </button>
                <button type="button" class="admin-btn admin-btn--danger admin-btn--sm" @click="deleteTarget = item">
                  <Trash2 class="h-3.5 w-3.5" /> Hapus
                </button>
              </div>
            </div>
          </li>
        </ul>
      </section>
    </template>

    <!-- Modal Tambah / Edit Muatan & Gaji Supir -->
    <AdminModal
      :open="modalOpen"
      :title="editingId ? 'Edit Muatan & Gaji Supir' : 'Tambah Muatan & Gaji Supir'"
      description="Catat detail muatan, gaji supir, dan seret (drag & drop) foto bukti kontainer."
      size="lg"
      @close="closeModal"
    >
      <form id="driver-load-form" class="space-y-4" @submit.prevent="save">
        <div class="grid gap-4 sm:grid-cols-2">
          <div>
            <label for="dl-date" class="admin-label">Tanggal Muatan *</label>
            <input id="dl-date" v-model="form.loadDate" type="date" class="admin-input" required :disabled="saving" />
          </div>
          <div>
            <label for="dl-vehicle" class="admin-label">Armada (opsional)</label>
            <select id="dl-vehicle" v-model="form.vehicleId" class="admin-input" :disabled="saving">
              <option value="">Pilih armada...</option>
              <option v-for="v in vehicles" :key="v.id" :value="String(v.id)">
                {{ v.plateNumber }} — {{ v.name }}
              </option>
            </select>
          </div>
          <div>
            <label for="dl-driver" class="admin-label">Nama Supir *</label>
            <input
              id="dl-driver"
              v-model="form.driverName"
              type="text"
              class="admin-input"
              maxlength="120"
              required
              :disabled="saving"
              placeholder="Nama supir"
            />
          </div>
          <div>
            <label for="dl-container" class="admin-label">Nomor Kontainer</label>
            <input
              id="dl-container"
              v-model="form.containerNo"
              type="text"
              class="admin-input uppercase"
              maxlength="60"
              :disabled="saving"
              placeholder="Contoh: MRKU 123456 7"
            />
          </div>
          <div>
            <label for="dl-customer" class="admin-label">Pelanggan</label>
            <input
              id="dl-customer"
              v-model="form.customerName"
              type="text"
              class="admin-input"
              maxlength="190"
              :disabled="saving"
              placeholder="PT Contoh Sejahtera"
            />
          </div>
          <div>
            <label for="dl-cargo" class="admin-label">Keterangan Muatan</label>
            <input
              id="dl-cargo"
              v-model="form.cargoDesc"
              type="text"
              class="admin-input"
              maxlength="255"
              :disabled="saving"
              placeholder="Contoh: Beras 20 Ton / Kontainer 20ft"
            />
          </div>
          <div>
            <label for="dl-origin" class="admin-label">Asal</label>
            <input
              id="dl-origin"
              v-model="form.origin"
              type="text"
              class="admin-input"
              maxlength="160"
              :disabled="saving"
              placeholder="Pelabuhan Dwikora"
            />
          </div>
          <div>
            <label for="dl-dest" class="admin-label">Tujuan</label>
            <input
              id="dl-dest"
              v-model="form.destination"
              type="text"
              class="admin-input"
              maxlength="160"
              :disabled="saving"
              placeholder="Sintang"
            />
          </div>
          <div>
            <label for="dl-wage" class="admin-label">Gaji / Borongan Supir (Rp) *</label>
            <input
              id="dl-wage"
              v-model="form.driverWage"
              type="number"
              min="0"
              step="any"
              class="admin-input"
              required
              :disabled="saving"
              placeholder="Contoh: 1500000"
            />
          </div>
          <div>
            <label for="dl-road" class="admin-label">Uang Jalan (Rp)</label>
            <input
              id="dl-road"
              v-model="form.roadMoney"
              type="number"
              min="0"
              step="any"
              class="admin-input"
              :disabled="saving"
              placeholder="Opsional, mis: 500000"
            />
          </div>
          <div>
            <label for="dl-status" class="admin-label">Status Gaji Supir *</label>
            <select id="dl-status" v-model="form.wageStatus" class="admin-input" :disabled="saving">
              <option v-for="st in WAGE_STATUSES" :key="st" :value="st">
                {{ WAGE_STATUS_LABELS[st] }}
              </option>
            </select>
          </div>
          <div v-if="form.wageStatus === 'dibayar'">
            <label for="dl-paid-date" class="admin-label">Tanggal Dibayar</label>
            <input id="dl-paid-date" v-model="form.paidDate" type="date" class="admin-input" :disabled="saving" />
          </div>
        </div>

        <div v-if="proofJobs.length">
          <label for="dl-proof-job" class="admin-label">Tautkan Tugas Bukti Kontainer (opsional)</label>
          <select id="dl-proof-job" v-model="form.proofJobId" class="admin-input" :disabled="saving">
            <option value="">Tidak ditautkan</option>
            <option v-for="pj in proofJobs" :key="pj.id" :value="String(pj.id)">
              {{ pj.containerNo }}{{ pj.driverName ? ` · ${pj.driverName}` : '' }} ({{ pj.photoCount }} foto GPS)
            </option>
          </select>
        </div>

        <!-- Drag and Drop Upload Bukti Kontainer -->
        <div>
          <span class="admin-label">Bukti Foto Kontainer (Drag &amp; Drop)</span>
          <input
            ref="formFileInput"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple
            class="sr-only"
            :disabled="saving || processingFormFiles"
            @change="onFormFileChange"
          />

          <div
            class="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-5 py-6 text-center transition"
            :class="
              isDraggingForm
                ? 'border-brand bg-brand-soft/80 text-brand-dark scale-[0.99]'
                : 'border-black/15 bg-cream/70 text-ink-soft hover:border-brand/50 hover:bg-brand-soft/30'
            "
            @click="formFileInput?.click()"
            @dragenter.prevent="isDraggingForm = true"
            @dragover.prevent="isDraggingForm = true"
            @dragleave.prevent="isDraggingForm = false"
            @drop.prevent="onFormDrop"
          >
            <Loader2 v-if="processingFormFiles" class="h-7 w-7 animate-spin text-brand" />
            <UploadCloud v-else class="h-7 w-7 text-brand" :stroke-width="2" />
            <p class="mt-2 text-[13px] font-extrabold text-ink">
              {{ isDraggingForm ? 'Lepaskan foto di sini...' : 'Seret & lepas (drag & drop) foto kontainer di sini' }}
            </p>
            <p class="mt-0.5 text-[11.5px] text-ink-mute">
              atau klik untuk memilih gambar (JPG, PNG, WebP · bisa banyak foto sekaligus)
            </p>
          </div>

          <!-- Preview Foto yang sudah ada (saat edit) & Antrean upload baru -->
          <div v-if="editingPhotos.length || queuedPhotos.length" class="mt-3 grid grid-cols-3 gap-2.5 sm:grid-cols-4">
            <div
              v-for="photo in editingPhotos"
              :key="`existing-${photo.id}`"
              class="group relative overflow-hidden rounded-xl border border-black/10 bg-cream"
            >
              <img :src="photo.photoUrl" :alt="photo.fileName" class="h-24 w-full object-cover" />
              <button
                type="button"
                class="absolute right-1.5 top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-red-600 text-white shadow transition hover:bg-red-700"
                title="Hapus foto ini"
                @click.stop="deletePhotoTarget = photo"
              >
                <X class="h-3.5 w-3.5" />
              </button>
            </div>

            <div
              v-for="q in queuedPhotos"
              :key="q.id"
              class="group relative overflow-hidden rounded-xl border-2 border-brand/40 bg-brand-soft/20"
            >
              <img :src="q.previewUrl" :alt="q.fileName" class="h-24 w-full object-cover" />
              <span class="absolute bottom-1 left-1 rounded bg-brand px-1.5 py-0.5 text-[9px] font-extrabold text-white">
                Baru
              </span>
              <button
                type="button"
                class="absolute right-1.5 top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-ink/80 text-white shadow transition hover:bg-ink"
                title="Batalkan foto ini"
                @click.stop="removeQueuedPhoto(q.id)"
              >
                <X class="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>

        <div>
          <label for="dl-notes" class="admin-label">Catatan (opsional)</label>
          <textarea
            id="dl-notes"
            v-model="form.notes"
            rows="2"
            class="admin-input resize-y"
            maxlength="1000"
            :disabled="saving"
            placeholder="Potongan kasbon, lembur, atau catatan tambahan..."
          />
        </div>

        <p v-if="formError" class="rounded-2xl border border-red-100 bg-red-50 px-4 py-3 text-[13px] font-semibold text-red-700" role="alert">
          {{ formError }}
        </p>
      </form>
      <template #footer>
        <button type="button" class="admin-btn admin-btn--soft" :disabled="saving" @click="closeModal">Batal</button>
        <button type="submit" form="driver-load-form" class="admin-btn admin-btn--brand" :disabled="saving || processingFormFiles">
          {{ saving ? 'Menyimpan...' : editingId ? 'Simpan Perubahan' : 'Simpan Muatan' }}
        </button>
      </template>
    </AdminModal>

    <!-- Modal Galeri & Drag-and-Drop Bukti Kontainer -->
    <AdminModal
      :open="!!galleryLoad"
      :title="`Bukti Kontainer · ${galleryLoad?.containerNo || galleryLoad?.driverName || ''}`"
      :description="galleryLoad ? `${galleryLoad.driverName} · ${formatDateId(galleryLoad.loadDate)}` : ''"
      size="lg"
      @close="galleryLoad = null"
    >
      <div class="space-y-4">
        <input
          ref="galleryFileInput"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple
          class="sr-only"
          :disabled="uploadingGallery"
          @change="onGalleryFileChange"
        />

        <!-- Dropzone Upload Cepat -->
        <div
          class="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-5 py-6 text-center transition"
          :class="
            isDraggingGallery
              ? 'border-brand bg-brand-soft/80 text-brand-dark'
              : 'border-black/15 bg-cream/70 text-ink-soft hover:border-brand/50 hover:bg-brand-soft/30'
          "
          @click="galleryFileInput?.click()"
          @dragenter.prevent="isDraggingGallery = true"
          @dragover.prevent="isDraggingGallery = true"
          @dragleave.prevent="isDraggingGallery = false"
          @drop.prevent="onGalleryDrop"
        >
          <Loader2 v-if="uploadingGallery" class="h-7 w-7 animate-spin text-brand" />
          <ImagePlus v-else class="h-7 w-7 text-brand" :stroke-width="2" />
          <p class="mt-2 text-[13px] font-extrabold text-ink">
            {{ uploadingGallery ? 'Mengunggah foto ke R2...' : isDraggingGallery ? 'Lepaskan untuk langsung mengunggah...' : 'Drag & drop foto bukti kontainer di sini' }}
          </p>
          <p class="mt-0.5 text-[11.5px] text-ink-mute">
            Foto langsung tersimpan ke Cloudflare R2
          </p>
        </div>

        <!-- Galeri Foto Muatan -->
        <div v-if="galleryLoad?.photos?.length" class="grid gap-3 sm:grid-cols-2">
          <article
            v-for="photo in galleryLoad.photos"
            :key="photo.id"
            class="overflow-hidden rounded-2xl border border-black/[0.08] bg-cream"
          >
            <a :href="photo.photoUrl" target="_blank" rel="noopener noreferrer" class="block">
              <img :src="photo.photoUrl" :alt="photo.fileName" class="h-52 w-full object-cover" />
            </a>
            <div class="flex items-center justify-between gap-2 px-3.5 py-2.5 text-[12px]">
              <span class="truncate font-semibold text-ink-soft">{{ photo.fileName || 'Bukti Kontainer' }}</span>
              <div class="flex items-center gap-2">
                <a :href="photo.photoUrl" target="_blank" rel="noopener noreferrer" class="text-brand hover:text-ink" title="Buka ukuran penuh">
                  <ExternalLink class="h-3.5 w-3.5" />
                </a>
                <button type="button" class="text-red-600 hover:text-red-800" title="Hapus foto" @click="deletePhotoTarget = photo">
                  <Trash2 class="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </article>
        </div>

        <!-- Foto dari Tugas Bukti Kontainer GPS (jika ditautkan) -->
        <div v-if="linkedProofJob?.photos?.length" class="border-t border-black/[0.06] pt-4">
          <p class="mb-2.5 text-[12px] font-extrabold uppercase tracking-[0.12em] text-ink-mute">
            Foto GPS dari Sopir ({{ linkedProofJob.containerNo }})
          </p>
          <div class="grid gap-3 sm:grid-cols-2">
            <a
              v-for="p in linkedProofJob.photos"
              :key="`linked-${p.id}`"
              :href="p.photoUrl"
              target="_blank"
              rel="noopener noreferrer"
              class="block overflow-hidden rounded-2xl border border-black/[0.08] bg-cream"
            >
              <img :src="p.photoUrl" alt="Bukti foto kontainer GPS" class="h-44 w-full object-cover" />
            </a>
          </div>
        </div>

        <p v-if="!galleryLoad?.photos?.length && !linkedProofJob?.photos?.length" class="py-4 text-center text-[13px] text-ink-mute">
          Belum ada foto bukti kontainer yang diunggah untuk muatan ini.
        </p>
      </div>
    </AdminModal>

    <AdminConfirm
      :open="!!deletePhotoTarget"
      title="Hapus foto bukti?"
      message="Foto bukti kontainer ini akan dihapus permanen dari Cloudflare R2."
      :loading="deletingPhoto"
      @cancel="deletePhotoTarget = null"
      @confirm="confirmDeletePhoto"
    />

    <AdminConfirm
      :open="!!deleteTarget"
      title="Hapus catatan muatan & gaji supir?"
      :message="`Data muatan ${deleteTarget?.driverName || ''} (${deleteTarget?.containerNo || formatDateId(deleteTarget?.loadDate || '')}) beserta seluruh foto buktinya akan dihapus permanen.`"
      :loading="deleting"
      @cancel="deleteTarget = null"
      @confirm="confirmDelete"
    />
  </div>
</template>
