<script setup lang="ts">
import {
  Camera,
  CheckCircle2,
  ClipboardPaste,
  Clock,
  Container,
  Download,
  ExternalLink,
  FileSpreadsheet,
  ImagePlus,
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Trash2,
  User,
  Wallet,
  X,
} from 'lucide-vue-next'
import { formatDateId, formatRupiah, todayIso } from '#shared/documents'
import { currentMonthIso, type VehicleRecord } from '#shared/expenses'
import {
  buildLoadsCsv,
  CONTAINER_SIZE_BADGE_CLASSES,
  CONTAINER_SIZES,
  formatDayNameId,
  LOAD_PAYMENT_STATUS_BADGE_CLASSES,
  LOAD_PAYMENT_STATUS_LABELS,
  LOAD_PAYMENT_STATUSES,
  parseWaLoadText,
  type ContainerSize,
  type DriverLoadListResponse,
  type DriverLoadPhotoRecord,
  type DriverLoadRecord,
  type LoadPaymentStatus,
} from '#shared/loads'

useHead({ title: 'Muatan & Gaji Supir · Admin Trijaya Mandiri' })
definePageMeta({ layout: 'admin', middleware: 'auth' })

const toast = useAdminToast()

const filterMonth = ref(currentMonthIso())
const filterDateFrom = ref('')
const filterDateTo = ref('')
const filterDriver = ref('')
const filterStatus = ref('')
const search = ref('')

const queryParams = computed(() => {
  const params: Record<string, string> = {}
  if (filterDateFrom.value || filterDateTo.value) {
    if (filterDateFrom.value) params.dateFrom = filterDateFrom.value
    if (filterDateTo.value) params.dateTo = filterDateTo.value
  } else if (filterMonth.value) {
    params.month = filterMonth.value
  }
  if (filterDriver.value) params.driver = filterDriver.value
  if (filterStatus.value) params.status = filterStatus.value
  if (search.value.trim()) params.search = search.value.trim()
  return params
})

const [loadsRes, vehiclesRes] = await Promise.all([
  useFetch<DriverLoadListResponse>('/api/admin/loads', {
    key: 'admin-loads-page',
    query: queryParams,
  }),
  useFetch<VehicleRecord[]>('/api/admin/vehicles', {
    key: 'admin-loads-vehicles',
  }),
])

const { data, pending, error, refresh } = loadsRes
const vehicles = computed(() => vehiclesRes.data.value ?? [])
const items = computed(() => data.value?.items ?? [])
const byDriver = computed(() => data.value?.byDriver ?? [])
const drivers = computed(() => {
  const names = new Set<string>()
  for (const name of data.value?.drivers ?? []) {
    if (name.trim()) names.add(name.trim())
  }
  for (const v of vehicles.value) {
    if (v.driverName?.trim()) names.add(v.driverName.trim())
  }
  return Array.from(names).sort((a, b) => a.localeCompare(b, 'id'))
})

const summary = computed(() => data.value?.summary ?? {
  totalTrips: 0,
  count20: 0,
  count40: 0,
  count45: 0,
  totalFee: 0,
  unpaidFee: 0,
  paidFee: 0,
  unpaidCount: 0,
  paidCount: 0,
})

const hasActiveFilter = computed(() =>
  Boolean(
    filterMonth.value
    || filterDateFrom.value
    || filterDateTo.value
    || filterDriver.value
    || filterStatus.value
    || search.value.trim(),
  ),
)

const resetFilters = () => {
  filterMonth.value = ''
  filterDateFrom.value = ''
  filterDateTo.value = ''
  filterDriver.value = ''
  filterStatus.value = ''
  search.value = ''
}

const slipLinkForDriver = (driverName: string) => {
  const params = new URLSearchParams()
  params.set('driver', driverName)
  if (filterDateFrom.value) params.set('dateFrom', filterDateFrom.value)
  if (filterDateTo.value) params.set('dateTo', filterDateTo.value)
  if (!filterDateFrom.value && !filterDateTo.value && filterMonth.value) {
    params.set('month', filterMonth.value)
  }
  return `/admin/muatan/slip?${params.toString()}`
}

/* ------------------------------------------------------------------ */
/* Modal Tambah (Batch / Tempel WA) & Edit                             */
/* ------------------------------------------------------------------ */

interface DraftLoadRow {
  driverName: string
  containerSize: ContainerSize
  destination: string
  driverFee: string
  containerNo: string
  vehicleId: string
  notes: string
}

const emptyDraftRow = (driverName = ''): DraftLoadRow => ({
  driverName,
  containerSize: '20"',
  destination: '',
  driverFee: '',
  containerNo: '',
  vehicleId: '',
  notes: '',
})

const createModalOpen = ref(false)
const createTab = ref<'rows' | 'paste'>('rows')
const createDate = ref(todayIso())
const createPaymentStatus = ref<LoadPaymentStatus>('belum_dibayar')
const draftRows = ref<DraftLoadRow[]>([emptyDraftRow()])
const waRawText = ref('')
const savingCreate = ref(false)
const createError = ref('')

const openCreateModal = (tab: 'rows' | 'paste' = 'rows') => {
  createTab.value = tab
  createDate.value = todayIso()
  createPaymentStatus.value = 'belum_dibayar'
  draftRows.value = [emptyDraftRow(filterDriver.value || '')]
  waRawText.value = ''
  createError.value = ''
  createModalOpen.value = true
}

const addDraftRow = () => {
  const lastDriver = draftRows.value[draftRows.value.length - 1]?.driverName || ''
  draftRows.value.push(emptyDraftRow(lastDriver))
}

const removeDraftRow = (index: number) => {
  if (draftRows.value.length <= 1) return
  draftRows.value.splice(index, 1)
}

const applyWaParse = () => {
  createError.value = ''
  const parsed = parseWaLoadText(waRawText.value)
  if (!parsed.length) {
    createError.value = 'Tidak ada baris muatan yang terbaca. Pastikan formatnya nama supir diikuti baris seperti 20"skw atau 40"sintang.'
    return
  }
  draftRows.value = parsed.map((row) => ({
    driverName: row.driverName,
    containerSize: row.containerSize,
    destination: row.destination,
    driverFee: '',
    containerNo: '',
    vehicleId: '',
    notes: '',
  }))
  createTab.value = 'rows'
  toast.success(`${parsed.length} muatan berhasil diurai. Lengkapi biaya supir lalu simpan.`)
}

const draftTotalFee = computed(() =>
  draftRows.value.reduce((sum, row) => sum + (Number(String(row.driverFee).replace(/[^\d.]/g, '')) || 0), 0),
)

const parseFeeNumber = (value: string): number => {
  const cleaned = String(value || '').replace(/[^\d.,]/g, '').replace(/\./g, '').replace(',', '.')
  const num = Number(cleaned)
  return Number.isFinite(num) && num >= 0 ? num : 0
}

const submitCreate = async () => {
  createError.value = ''
  if (!createDate.value) {
    createError.value = 'Pilih tanggal muatan terlebih dahulu.'
    return
  }
  const cleaned = draftRows.value
    .map((row) => ({
      loadDate: createDate.value,
      driverName: row.driverName.trim(),
      containerSize: row.containerSize,
      destination: row.destination.trim(),
      containerNo: row.containerNo.trim(),
      vehicleId: row.vehicleId ? Number(row.vehicleId) : null,
      driverFee: parseFeeNumber(row.driverFee),
      paymentStatus: createPaymentStatus.value,
      notes: row.notes.trim(),
    }))
    .filter((row) => row.driverName || row.destination)

  if (!cleaned.length) {
    createError.value = 'Isi minimal satu baris muatan lengkap (nama supir dan tujuan).'
    return
  }
  const incomplete = cleaned.find((row) => !row.driverName || !row.destination)
  if (incomplete) {
    createError.value = 'Setiap baris harus memiliki nama supir dan tujuan.'
    return
  }

  savingCreate.value = true
  try {
    await $fetch('/api/admin/loads', {
      method: 'POST',
      body: { items: cleaned },
    })
    toast.success(`${cleaned.length} catatan muatan berhasil disimpan.`)
    createModalOpen.value = false
    await refresh()
  } catch (err: any) {
    createError.value = err?.data?.message || 'Gagal menyimpan catatan muatan.'
  } finally {
    savingCreate.value = false
  }
}

/* Modal Edit Satuan */
const editModalOpen = ref(false)
const editingId = ref<number | null>(null)
const savingEdit = ref(false)
const editError = ref('')
const editForm = reactive({
  loadDate: todayIso(),
  driverName: '',
  containerSize: '20"' as ContainerSize,
  destination: '',
  containerNo: '',
  vehicleId: '',
  driverFee: '',
  paymentStatus: 'belum_dibayar' as LoadPaymentStatus,
  notes: '',
})

const openEditModal = (item: DriverLoadRecord) => {
  editingId.value = item.id
  editForm.loadDate = item.loadDate
  editForm.driverName = item.driverName
  editForm.containerSize = item.containerSize
  editForm.destination = item.destination
  editForm.containerNo = item.containerNo
  editForm.vehicleId = item.vehicleId ? String(item.vehicleId) : ''
  editForm.driverFee = String(item.driverFee || 0)
  editForm.paymentStatus = item.paymentStatus
  editForm.notes = item.notes
  editPhotos.value = [...(item.photos || [])]
  editError.value = ''
  editModalOpen.value = true
}

const submitEdit = async () => {
  if (!editingId.value) return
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
        vehicleId: editForm.vehicleId ? Number(editForm.vehicleId) : null,
        driverFee: parseFeeNumber(editForm.driverFee),
        paymentStatus: editForm.paymentStatus,
        notes: editForm.notes.trim(),
      },
    })
    toast.success('Catatan muatan diperbarui.')
    editModalOpen.value = false
    await refresh()
  } catch (err: any) {
    editError.value = err?.data?.message || 'Gagal memperbarui catatan muatan.'
  } finally {
    savingEdit.value = false
  }
}

/* ---------------- Upload Bukti Kontainer (Drag & Drop) ---------------- */
const compressImage = (file: File): Promise<{ blob: Blob; fileName: string }> =>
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
          resolve({ blob, fileName: `${cleanName}.jpg` })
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

const editPhotos = ref<DriverLoadPhotoRecord[]>([])
const isDraggingEdit = ref(false)
const uploadingEditPhotos = ref(false)
const editFileInput = ref<HTMLInputElement | null>(null)

const galleryLoad = ref<DriverLoadRecord | null>(null)
const isDraggingGallery = ref(false)
const uploadingGallery = ref(false)
const galleryFileInput = ref<HTMLInputElement | null>(null)

const deletePhotoTarget = ref<DriverLoadPhotoRecord | null>(null)
const deletingPhoto = ref(false)

const uploadProofFiles = async (loadId: number, fileList: FileList | File[]) => {
  const files = Array.from(fileList).filter((f) => f.type.startsWith('image/'))
  if (!files.length) {
    toast.error('Pilih atau seret file gambar (JPG, PNG, WebP).')
    return null
  }
  const fd = new FormData()
  for (const file of files) {
    const processed = await compressImage(file)
    fd.append('photos', processed.blob, processed.fileName)
  }
  return await $fetch<DriverLoadPhotoRecord[]>(`/api/admin/loads/${loadId}/photos`, {
    method: 'POST',
    body: fd,
  })
}

const handleEditFiles = async (fileList: FileList | File[]) => {
  if (!editingId.value || uploadingEditPhotos.value) return
  uploadingEditPhotos.value = true
  try {
    const uploaded = await uploadProofFiles(editingId.value, fileList)
    if (uploaded?.length) {
      editPhotos.value.push(...uploaded)
      toast.success(`${uploaded.length} foto bukti kontainer diunggah.`)
      await refresh()
    }
  } catch (err: any) {
    toast.error(err?.data?.message || err?.message || 'Gagal mengunggah foto bukti.')
  } finally {
    uploadingEditPhotos.value = false
    if (editFileInput.value) editFileInput.value.value = ''
  }
}

const onEditDrop = async (e: DragEvent) => {
  isDraggingEdit.value = false
  if (e.dataTransfer?.files?.length) {
    await handleEditFiles(e.dataTransfer.files)
  }
}

const onEditFileChange = async (e: Event) => {
  const input = e.target as HTMLInputElement
  if (input.files?.length) {
    await handleEditFiles(input.files)
  }
}

const handleGalleryFiles = async (fileList: FileList | File[]) => {
  if (!galleryLoad.value || uploadingGallery.value) return
  uploadingGallery.value = true
  try {
    const uploaded = await uploadProofFiles(galleryLoad.value.id, fileList)
    if (uploaded?.length) {
      toast.success(`${uploaded.length} foto bukti kontainer diunggah.`)
      await refresh()
      galleryLoad.value = items.value.find((i) => i.id === galleryLoad.value!.id) || null
    }
  } catch (err: any) {
    toast.error(err?.data?.message || err?.message || 'Gagal mengunggah foto bukti.')
  } finally {
    uploadingGallery.value = false
    if (galleryFileInput.value) galleryFileInput.value.value = ''
  }
}

const onGalleryDrop = async (e: DragEvent) => {
  isDraggingGallery.value = false
  if (e.dataTransfer?.files?.length) {
    await handleGalleryFiles(e.dataTransfer.files)
  }
}

const onGalleryFileChange = async (e: Event) => {
  const input = e.target as HTMLInputElement
  if (input.files?.length) {
    await handleGalleryFiles(input.files)
  }
}

const confirmDeletePhoto = async () => {
  if (!deletePhotoTarget.value || deletingPhoto.value) return
  deletingPhoto.value = true
  try {
    const targetId = deletePhotoTarget.value.id
    await $fetch(`/api/admin/loads/photos/${targetId}`, { method: 'DELETE' })
    toast.success('Foto bukti kontainer dihapus.')
    editPhotos.value = editPhotos.value.filter((p) => p.id !== targetId)
    deletePhotoTarget.value = null
    await refresh()
    if (galleryLoad.value) {
      galleryLoad.value = items.value.find((i) => i.id === galleryLoad.value!.id) || null
    }
  } catch (err: any) {
    toast.error(err?.data?.message || 'Gagal menghapus foto bukti.')
  } finally {
    deletingPhoto.value = false
  }
}

/* Toggle status bayar cepat */
const togglingId = ref<number | null>(null)
const togglePaymentStatus = async (item: DriverLoadRecord) => {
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
        ? `Muatan ${item.driverName} (${item.destination}) ditandai Sudah Dibayar.`
        : `Status dikembalikan ke Belum Dibayar.`,
    )
    await refresh()
  } catch (err: any) {
    toast.error(err?.data?.message || 'Gagal mengubah status pembayaran.')
  } finally {
    togglingId.value = null
  }
}

/* Hapus */
const deleteTarget = ref<DriverLoadRecord | null>(null)
const deleting = ref(false)
const confirmDelete = async () => {
  if (!deleteTarget.value) return
  deleting.value = true
  try {
    await $fetch(`/api/admin/loads/${deleteTarget.value.id}`, { method: 'DELETE' })
    toast.success('Catatan muatan dihapus.')
    deleteTarget.value = null
    await refresh()
  } catch (err: any) {
    toast.error(err?.data?.message || 'Gagal menghapus catatan muatan.')
  } finally {
    deleting.value = false
  }
}

/* Ekspor CSV */
const exportCsv = () => {
  if (!items.value.length || !import.meta.client) return
  const csv = '\uFEFF' + buildLoadsCsv(items.value)
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `muatan-supir-${filterMonth.value || todayIso()}.csv`
  a.click()
  URL.revokeObjectURL(url)
}
</script>

<template>
  <div>
    <AdminPageHeader
      eyebrow="Operasional & Armada"
      title="Muatan & Gaji Supir"
      description="Catat daftar muatan harian beserta ukuran feet kontainer, tujuan, dan biaya supir untuk langsung dicetak menjadi slip gaji."
    >
      <template #actions>
        <button
          type="button"
          class="inline-flex items-center gap-2 rounded-full border border-black/10 bg-white px-4 py-2.5 text-[12.5px] font-bold text-ink transition hover:border-brand hover:text-brand"
          @click="openCreateModal('paste')"
        >
          <ClipboardPaste class="h-4 w-4" :stroke-width="2.2" />
          <span>Tempel dari WA</span>
        </button>
        <NuxtLink
          to="/admin/muatan/slip"
          class="inline-flex items-center gap-2 rounded-full border border-black/10 bg-white px-4 py-2.5 text-[12.5px] font-bold text-ink transition hover:border-brand hover:text-brand"
        >
          <FileSpreadsheet class="h-4 w-4" :stroke-width="2.2" />
          <span>Slip Gaji</span>
        </NuxtLink>
        <button
          type="button"
          class="inline-flex items-center gap-2 rounded-full bg-brand px-5 py-2.5 text-[12.5px] font-bold text-white shadow-[0_14px_30px_-14px_rgba(0,148,68,0.85)] transition hover:bg-brand-dark"
          @click="openCreateModal('rows')"
        >
          <Plus class="h-4 w-4" :stroke-width="2.4" />
          <span>Tambah Muatan</span>
        </button>
      </template>
    </AdminPageHeader>

    <!-- Datalist autocomplete nama supir -->
    <datalist id="driver-name-options">
      <option v-for="name in drivers" :key="name" :value="name" />
    </datalist>

    <!-- Kartu Ringkasan -->
    <div class="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <div class="rounded-[24px] border border-black/[0.06] bg-white p-5">
        <div class="flex items-center justify-between text-ink-soft">
          <span class="text-[11px] font-extrabold uppercase tracking-[0.14em]">Total Muatan</span>
          <Container class="h-4 w-4 text-brand" />
        </div>
        <p class="mt-3 font-display text-[28px] font-extrabold leading-none tracking-[-0.04em] text-ink">
          {{ summary.totalTrips }} <span class="text-[14px] font-bold text-ink-soft">rit</span>
        </p>
        <p class="mt-2 text-[12px] text-ink-soft">
          {{ summary.count20 }}× 20" · {{ summary.count40 }}× 40"<span v-if="summary.count45"> · {{ summary.count45 }}× 45"</span>
        </p>
      </div>

      <div class="rounded-[24px] border border-black/[0.06] bg-white p-5">
        <div class="flex items-center justify-between text-ink-soft">
          <span class="text-[11px] font-extrabold uppercase tracking-[0.14em]">Total Biaya Supir</span>
          <Wallet class="h-4 w-4 text-brand" />
        </div>
        <p class="mt-3 font-display text-[24px] font-extrabold leading-none tracking-[-0.03em] text-ink">
          {{ formatRupiah(summary.totalFee) }}
        </p>
        <p class="mt-2 text-[12px] text-ink-soft">Sesuai filter aktif</p>
      </div>

      <div class="rounded-[24px] border border-black/[0.06] bg-white p-5">
        <div class="flex items-center justify-between text-[#9a5b00]">
          <span class="text-[11px] font-extrabold uppercase tracking-[0.14em]">Belum Dibayar</span>
          <Clock class="h-4 w-4" />
        </div>
        <p class="mt-3 font-display text-[24px] font-extrabold leading-none tracking-[-0.03em] text-[#9a5b00]">
          {{ formatRupiah(summary.unpaidFee) }}
        </p>
        <p class="mt-2 text-[12px] text-ink-soft">{{ summary.unpaidCount }} muatan</p>
      </div>

      <div class="rounded-[24px] border border-black/[0.06] bg-white p-5">
        <div class="flex items-center justify-between text-brand-dark">
          <span class="text-[11px] font-extrabold uppercase tracking-[0.14em]">Sudah Dibayar</span>
          <CheckCircle2 class="h-4 w-4 text-brand" />
        </div>
        <p class="mt-3 font-display text-[24px] font-extrabold leading-none tracking-[-0.03em] text-brand-dark">
          {{ formatRupiah(summary.paidFee) }}
        </p>
        <p class="mt-2 text-[12px] text-ink-soft">{{ summary.paidCount }} muatan</p>
      </div>
    </div>

    <!-- Ringkasan per Supir -->
    <div v-if="byDriver.length" class="mb-6">
      <div class="mb-3 flex items-center justify-between">
        <h2 class="text-[12px] font-extrabold uppercase tracking-[0.16em] text-ink-soft">
          Rekap per Supir
        </h2>
        <span class="text-[12px] text-ink-soft">Klik Slip Gaji untuk mencetak</span>
      </div>
      <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <div
          v-for="drv in byDriver"
          :key="drv.driverName"
          class="flex flex-col justify-between gap-3 rounded-[22px] border border-black/[0.06] bg-white p-4 transition hover:border-brand/40"
        >
          <div class="flex items-start justify-between gap-3">
            <div class="min-w-0">
              <p class="flex items-center gap-2 font-display text-[17px] font-extrabold tracking-[-0.02em] text-ink">
                <User class="h-4 w-4 shrink-0 text-brand" />
                <span class="truncate">{{ drv.driverName }}</span>
              </p>
              <p class="mt-1 text-[12px] text-ink-soft">
                {{ drv.totalTrips }} muatan · {{ drv.count20 }}× 20" · {{ drv.count40 }}× 40"<span v-if="drv.count45"> · {{ drv.count45 }}× 45"</span>
              </p>
            </div>
            <p class="shrink-0 font-display text-[16px] font-extrabold text-ink">
              {{ formatRupiah(drv.totalFee) }}
            </p>
          </div>

          <div class="flex items-center justify-between gap-2 border-t border-black/[0.05] pt-3">
            <span
              class="rounded-full px-2.5 py-1 text-[11px] font-bold"
              :class="drv.unpaidFee > 0 ? 'bg-[#fff1d6] text-[#9a5b00]' : 'bg-brand-soft text-brand-dark'"
            >
              {{ drv.unpaidFee > 0 ? `Belum: ${formatRupiah(drv.unpaidFee)}` : 'Lunas semua' }}
            </span>
            <NuxtLink
              :to="slipLinkForDriver(drv.driverName)"
              class="inline-flex items-center gap-1.5 rounded-full bg-ink px-3.5 py-1.5 text-[11.5px] font-bold text-white transition hover:bg-brand"
            >
              <FileSpreadsheet class="h-3.5 w-3.5" />
              <span>Slip Gaji</span>
            </NuxtLink>
          </div>
        </div>
      </div>
    </div>

    <!-- Filter Bar -->
    <div class="mb-5 rounded-[24px] border border-black/[0.06] bg-white p-4">
      <div class="grid gap-3 md:grid-cols-2 lg:grid-cols-6">
        <div class="relative lg:col-span-2">
          <Search class="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-soft" />
          <input
            v-model="search"
            type="text"
            placeholder="Cari supir, tujuan, no. kontainer..."
            class="w-full rounded-2xl border border-black/10 bg-[#f8faf8] py-2.5 pl-10 pr-3.5 text-[13px] font-medium text-ink outline-none transition focus:border-brand focus:bg-white"
          />
        </div>

        <div>
          <input
            v-model="filterMonth"
            type="month"
            title="Filter Bulan"
            class="w-full rounded-2xl border border-black/10 bg-[#f8faf8] px-3.5 py-2.5 text-[13px] font-medium text-ink outline-none transition focus:border-brand focus:bg-white"
          />
        </div>

        <div>
          <select
            v-model="filterDriver"
            class="w-full rounded-2xl border border-black/10 bg-[#f8faf8] px-3.5 py-2.5 text-[13px] font-medium text-ink outline-none transition focus:border-brand focus:bg-white"
          >
            <option value="">Semua Supir</option>
            <option v-for="name in drivers" :key="name" :value="name">{{ name }}</option>
          </select>
        </div>

        <div>
          <select
            v-model="filterStatus"
            class="w-full rounded-2xl border border-black/10 bg-[#f8faf8] px-3.5 py-2.5 text-[13px] font-medium text-ink outline-none transition focus:border-brand focus:bg-white"
          >
            <option value="">Semua Status</option>
            <option v-for="status in LOAD_PAYMENT_STATUSES" :key="status" :value="status">
              {{ LOAD_PAYMENT_STATUS_LABELS[status] }}
            </option>
          </select>
        </div>

        <div class="flex items-center gap-2">
          <button
            v-if="hasActiveFilter"
            type="button"
            class="inline-flex flex-1 items-center justify-center gap-1.5 rounded-2xl border border-black/10 bg-white px-3 py-2.5 text-[12.5px] font-bold text-ink-soft transition hover:border-ink hover:text-ink"
            @click="resetFilters"
          >
            <RotateCcw class="h-3.5 w-3.5" />
            <span>Reset</span>
          </button>
          <button
            type="button"
            class="inline-flex flex-1 items-center justify-center gap-1.5 rounded-2xl border border-black/10 bg-white px-3 py-2.5 text-[12.5px] font-bold text-ink transition hover:border-brand hover:text-brand"
            :disabled="!items.length"
            @click="exportCsv"
          >
            <Download class="h-3.5 w-3.5" />
            <span>CSV</span>
          </button>
        </div>
      </div>

      <!-- Filter rentang tanggal opsional -->
      <div class="mt-3 flex flex-wrap items-center gap-2 border-t border-black/[0.05] pt-3 text-[12px]">
        <span class="font-bold text-ink-soft">Atau rentang tanggal:</span>
        <input
          v-model="filterDateFrom"
          type="date"
          class="rounded-xl border border-black/10 bg-[#f8faf8] px-2.5 py-1.5 text-[12px] font-medium text-ink outline-none focus:border-brand"
        />
        <span class="text-ink-soft">s/d</span>
        <input
          v-model="filterDateTo"
          type="date"
          class="rounded-xl border border-black/10 bg-[#f8faf8] px-2.5 py-1.5 text-[12px] font-medium text-ink outline-none focus:border-brand"
        />
        <button
          type="button"
          class="ml-auto inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-[12px] font-bold text-ink-soft transition hover:text-brand"
          @click="refresh()"
        >
          <RefreshCw class="h-3.5 w-3.5" :class="pending ? 'animate-spin' : ''" />
          <span>Muat ulang</span>
        </button>
      </div>
    </div>

    <!-- Tabel Daftar Muatan -->
    <div class="overflow-hidden rounded-[26px] border border-black/[0.06] bg-white">
      <div v-if="error" class="p-8 text-center">
        <p class="text-sm font-bold text-red-700">Gagal memuat data muatan.</p>
        <p class="mt-1 text-xs text-ink-soft">
          Pastikan tabel database sudah dimigrasi (jalankan <code>npm run db:migrate</code>).
        </p>
        <button
          type="button"
          class="mt-4 rounded-full bg-ink px-4 py-2 text-xs font-bold text-white"
          @click="refresh()"
        >
          Coba Lagi
        </button>
      </div>

      <div v-else-if="pending && !items.length" class="p-10 text-center text-sm text-ink-soft">
        Memuat catatan muatan...
      </div>

      <div v-else-if="!items.length" class="p-10 text-center">
        <p class="font-display text-[18px] font-extrabold text-ink">Belum ada catatan muatan</p>
        <p class="mt-1.5 text-sm text-ink-soft">
          Tambahkan muatan satu per satu atau tempel langsung daftar muatan dari WhatsApp.
        </p>
        <div class="mt-5 flex flex-wrap justify-center gap-2">
          <button
            type="button"
            class="inline-flex items-center gap-2 rounded-full border border-black/10 bg-white px-4 py-2.5 text-[12.5px] font-bold text-ink hover:border-brand hover:text-brand"
            @click="openCreateModal('paste')"
          >
            <ClipboardPaste class="h-4 w-4" />
            <span>Tempel dari WA</span>
          </button>
          <button
            type="button"
            class="inline-flex items-center gap-2 rounded-full bg-brand px-5 py-2.5 text-[12.5px] font-bold text-white hover:bg-brand-dark"
            @click="openCreateModal('rows')"
          >
            <Plus class="h-4 w-4" />
            <span>Tambah Muatan</span>
          </button>
        </div>
      </div>

      <div v-else class="overflow-x-auto">
        <table class="w-full min-w-[780px] text-left text-[13px]">
          <thead class="border-b border-black/[0.06] bg-[#f8faf8] text-[10.5px] font-extrabold uppercase tracking-[0.14em] text-ink-soft">
            <tr>
              <th class="px-5 py-3.5">Tanggal / Hari</th>
              <th class="px-4 py-3.5">Supir</th>
              <th class="px-4 py-3.5">Feet</th>
              <th class="px-4 py-3.5">Tujuan</th>
              <th class="px-4 py-3.5 text-center">Bukti</th>
              <th class="px-4 py-3.5 text-right">Biaya Supir</th>
              <th class="px-4 py-3.5 text-center">Status</th>
              <th class="px-5 py-3.5 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-black/[0.05]">
            <tr v-for="item in items" :key="item.id" class="transition hover:bg-[#fafcfa]">
              <td class="px-5 py-3.5 whitespace-nowrap">
                <p class="font-bold text-ink">{{ formatDateId(item.loadDate) }}</p>
                <p class="text-[11.5px] text-ink-soft">{{ formatDayNameId(item.loadDate) }}</p>
              </td>
              <td class="px-4 py-3.5">
                <p class="font-extrabold text-ink">{{ item.driverName }}</p>
                <p v-if="item.vehiclePlateNumber" class="text-[11px] text-ink-soft">{{ item.vehiclePlateNumber }}</p>
              </td>
              <td class="px-4 py-3.5 whitespace-nowrap">
                <span
                  class="inline-flex rounded-full px-2.5 py-1 text-[11.5px] font-extrabold"
                  :class="CONTAINER_SIZE_BADGE_CLASSES[item.containerSize]"
                >
                  {{ item.containerSize }}
                </span>
              </td>
              <td class="px-4 py-3.5">
                <p class="font-bold text-ink">{{ item.destination }}</p>
                <p v-if="item.containerNo || item.notes" class="text-[11.5px] text-ink-soft">
                  <span v-if="item.containerNo">{{ item.containerNo }}</span>
                  <span v-if="item.containerNo && item.notes"> · </span>
                  <span v-if="item.notes">{{ item.notes }}</span>
                </p>
              </td>
              <td class="px-4 py-3.5 text-center whitespace-nowrap">
                <div v-if="item.photos?.length" class="inline-flex items-center gap-1.5">
                  <button
                    v-for="photo in item.photos.slice(0, 3)"
                    :key="photo.id"
                    type="button"
                    class="group relative h-10 w-10 overflow-hidden rounded-lg border border-black/10 bg-[#f8faf8] transition hover:border-brand hover:ring-2 hover:ring-brand/30"
                    :title="photo.fileName || 'Lihat foto bukti'"
                    @click="galleryLoad = item"
                  >
                    <img
                      :src="photo.photoUrl"
                      :alt="photo.fileName || 'Bukti kontainer'"
                      class="h-full w-full object-cover transition group-hover:scale-105"
                      loading="lazy"
                    />
                  </button>
                  <button
                    v-if="item.photos.length > 3"
                    type="button"
                    class="flex h-10 min-w-[2.25rem] items-center justify-center rounded-lg border border-black/10 bg-[#f8faf8] px-1.5 text-[11px] font-extrabold text-ink-soft transition hover:border-brand hover:text-brand"
                    title="Lihat semua foto"
                    @click="galleryLoad = item"
                  >
                    +{{ item.photos.length - 3 }}
                  </button>
                  <button
                    type="button"
                    class="flex h-8 w-8 items-center justify-center rounded-full border border-dashed border-brand/40 bg-brand-soft/40 text-brand-dark transition hover:bg-brand hover:text-white"
                    title="Tambah / drag & drop foto bukti"
                    @click="galleryLoad = item"
                  >
                    <Plus class="h-3.5 w-3.5" />
                  </button>
                </div>
                <button
                  v-else
                  type="button"
                  class="inline-flex items-center gap-1.5 rounded-full border border-black/10 bg-[#f8faf8] px-3 py-1 text-[11px] font-bold text-ink-soft transition hover:border-brand/40 hover:text-brand"
                  @click="galleryLoad = item"
                >
                  <Camera class="h-3.5 w-3.5" />
                  <span>Upload</span>
                </button>
              </td>
              <td class="px-4 py-3.5 text-right whitespace-nowrap">
                <p class="font-extrabold" :class="item.driverFee > 0 ? 'text-ink' : 'text-ink-soft'">
                  {{ formatRupiah(item.driverFee) }}
                </p>
              </td>
              <td class="px-4 py-3.5 text-center whitespace-nowrap">
                <button
                  type="button"
                  class="inline-flex rounded-full px-3 py-1 text-[11px] font-bold transition hover:opacity-80"
                  :class="LOAD_PAYMENT_STATUS_BADGE_CLASSES[item.paymentStatus]"
                  :disabled="togglingId === item.id"
                  title="Klik untuk ubah status pembayaran"
                  @click="togglePaymentStatus(item)"
                >
                  {{ LOAD_PAYMENT_STATUS_LABELS[item.paymentStatus] }}
                </button>
              </td>
              <td class="px-5 py-3.5 text-right whitespace-nowrap">
                <div class="inline-flex items-center gap-1.5">
                  <button
                    type="button"
                    class="flex h-8 w-8 items-center justify-center rounded-full bg-[#eef4ef] text-ink-soft transition hover:bg-brand hover:text-white"
                    title="Edit"
                    @click="openEditModal(item)"
                  >
                    <Pencil class="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    class="flex h-8 w-8 items-center justify-center rounded-full bg-[#fdecec] text-[#b42318] transition hover:bg-[#b42318] hover:text-white"
                    title="Hapus"
                    @click="deleteTarget = item"
                  >
                    <Trash2 class="h-3.5 w-3.5" />
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- Modal Tambah Muatan (Multi-baris & Tempel WA) -->
    <AdminModal
      :open="createModalOpen"
      title="Tambah Catatan Muatan"
      description="Input satu atau banyak muatan sekaligus, atau tempel langsung daftar dari WhatsApp."
      size="lg"
      @close="createModalOpen = false"
    >
      <div class="mb-4 flex gap-2 rounded-2xl bg-[#f1f5f1] p-1">
        <button
          type="button"
          class="flex-1 rounded-xl px-3 py-2 text-[12.5px] font-bold transition"
          :class="createTab === 'rows' ? 'bg-white text-ink shadow-sm' : 'text-ink-soft hover:text-ink'"
          @click="createTab = 'rows'"
        >
          Input Baris ({{ draftRows.length }})
        </button>
        <button
          type="button"
          class="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-[12.5px] font-bold transition"
          :class="createTab === 'paste' ? 'bg-white text-ink shadow-sm' : 'text-ink-soft hover:text-ink'"
          @click="createTab = 'paste'"
        >
          <ClipboardPaste class="h-3.5 w-3.5" />
          <span>Tempel dari WA</span>
        </button>
      </div>

      <div v-if="createError" class="mb-4 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-[12.5px] font-medium text-red-700">
        {{ createError }}
      </div>

      <!-- Tab Tempel WA -->
      <div v-if="createTab === 'paste'" class="space-y-3">
        <p class="text-[12.5px] text-ink-soft">
          Tempel daftar muatan dari WhatsApp, lalu klik <strong>Urai Daftar</strong>. Setelah itu Anda tinggal mengisi biaya supirnya.
        </p>
        <textarea
          v-model="waRawText"
          rows="9"
          placeholder="Muatan senin&#10;Roy&#10;40&quot;sintang&#10;&#10;Toni&#10;20&quot;skw&#10;&#10;Elsa&#10;20&quot;iap&#10;20&quot;iap&#10;20&quot;bp wendy"
          class="w-full rounded-2xl border border-black/10 bg-[#f8faf8] p-4 font-mono text-[13px] text-ink outline-none focus:border-brand focus:bg-white"
        />
        <button
          type="button"
          class="inline-flex items-center gap-2 rounded-full bg-ink px-5 py-2.5 text-[12.5px] font-bold text-white transition hover:bg-brand"
          @click="applyWaParse"
        >
          <ClipboardPaste class="h-4 w-4" />
          <span>Urai Daftar ke Baris</span>
        </button>
      </div>

      <!-- Tab Input Baris -->
      <div v-else class="space-y-4">
        <div class="grid gap-3 sm:grid-cols-2">
          <label class="block">
            <span class="mb-1 block text-[11.5px] font-extrabold uppercase tracking-[0.12em] text-ink-soft">Tanggal Muatan</span>
            <input
              v-model="createDate"
              type="date"
              class="w-full rounded-2xl border border-black/10 bg-[#f8faf8] px-3.5 py-2.5 text-[13px] font-bold text-ink outline-none focus:border-brand focus:bg-white"
            />
            <span v-if="createDate" class="mt-1 block text-[11px] font-medium text-brand-dark">
              Hari: {{ formatDayNameId(createDate) }}
            </span>
          </label>
          <label class="block">
            <span class="mb-1 block text-[11.5px] font-extrabold uppercase tracking-[0.12em] text-ink-soft">Status Pembayaran Awal</span>
            <select
              v-model="createPaymentStatus"
              class="w-full rounded-2xl border border-black/10 bg-[#f8faf8] px-3.5 py-2.5 text-[13px] font-bold text-ink outline-none focus:border-brand focus:bg-white"
            >
              <option v-for="status in LOAD_PAYMENT_STATUSES" :key="status" :value="status">
                {{ LOAD_PAYMENT_STATUS_LABELS[status] }}
              </option>
            </select>
          </label>
        </div>

        <div class="space-y-3">
          <div
            v-for="(row, idx) in draftRows"
            :key="idx"
            class="rounded-2xl border border-black/[0.07] bg-[#f8faf8] p-3.5"
          >
            <div class="mb-2.5 flex items-center justify-between">
              <span class="text-[11px] font-extrabold uppercase tracking-[0.14em] text-ink-soft">
                Muatan #{{ idx + 1 }}
              </span>
              <button
                v-if="draftRows.length > 1"
                type="button"
                class="text-[11.5px] font-bold text-red-600 hover:underline"
                @click="removeDraftRow(idx)"
              >
                Hapus baris
              </button>
            </div>
            <div class="grid gap-2.5 sm:grid-cols-12">
              <div class="sm:col-span-3">
                <input
                  v-model="row.driverName"
                  list="driver-name-options"
                  type="text"
                  placeholder="Nama supir"
                  class="w-full rounded-xl border border-black/10 bg-white px-3 py-2 text-[13px] font-semibold text-ink outline-none focus:border-brand"
                />
              </div>
              <div class="sm:col-span-2">
                <select
                  v-model="row.containerSize"
                  class="w-full rounded-xl border border-black/10 bg-white px-2.5 py-2 text-[13px] font-bold text-ink outline-none focus:border-brand"
                >
                  <option v-for="size in CONTAINER_SIZES" :key="size" :value="size">{{ size }}</option>
                </select>
              </div>
              <div class="sm:col-span-4">
                <input
                  v-model="row.destination"
                  type="text"
                  placeholder="Tujuan (mis. Sintang, SKW)"
                  class="w-full rounded-xl border border-black/10 bg-white px-3 py-2 text-[13px] font-semibold text-ink outline-none focus:border-brand"
                />
              </div>
              <div class="sm:col-span-3">
                <input
                  v-model="row.driverFee"
                  type="text"
                  inputmode="numeric"
                  placeholder="Biaya Rp"
                  class="w-full rounded-xl border border-black/10 bg-white px-3 py-2 text-[13px] font-bold text-ink outline-none focus:border-brand"
                />
              </div>
            </div>
            <div class="mt-2 grid gap-2.5 sm:grid-cols-3">
              <input
                v-model="row.containerNo"
                type="text"
                placeholder="No. kontainer (opsional)"
                class="w-full rounded-xl border border-black/10 bg-white px-3 py-1.5 text-[12px] text-ink outline-none focus:border-brand"
              />
              <select
                v-model="row.vehicleId"
                class="w-full rounded-xl border border-black/10 bg-white px-2.5 py-1.5 text-[12px] text-ink outline-none focus:border-brand"
              >
                <option value="">Armada (opsional)</option>
                <option v-for="v in vehicles" :key="v.id" :value="String(v.id)">
                  {{ v.plateNumber }} — {{ v.name }}
                </option>
              </select>
              <input
                v-model="row.notes"
                type="text"
                placeholder="Catatan (opsional)"
                class="w-full rounded-xl border border-black/10 bg-white px-3 py-1.5 text-[12px] text-ink outline-none focus:border-brand"
              />
            </div>
          </div>
        </div>

        <div class="flex flex-wrap items-center justify-between gap-2 pt-1">
          <button
            type="button"
            class="inline-flex items-center gap-1.5 rounded-full border border-dashed border-brand/50 bg-brand-soft/40 px-4 py-2 text-[12.5px] font-bold text-brand-dark transition hover:bg-brand-soft"
            @click="addDraftRow"
          >
            <Plus class="h-4 w-4" />
            <span>Tambah Baris</span>
          </button>
          <p class="text-[13px] font-bold text-ink">
            Total biaya: <span class="text-brand-dark">{{ formatRupiah(draftTotalFee) }}</span>
          </p>
        </div>
      </div>

      <template #footer>
        <button
          type="button"
          class="rounded-full border border-black/10 bg-white px-5 py-2.5 text-[12.5px] font-bold text-ink-soft transition hover:text-ink"
          @click="createModalOpen = false"
        >
          Batal
        </button>
        <button
          v-if="createTab === 'rows'"
          type="button"
          class="rounded-full bg-brand px-6 py-2.5 text-[12.5px] font-bold text-white transition hover:bg-brand-dark disabled:opacity-60"
          :disabled="savingCreate"
          @click="submitCreate"
        >
          {{ savingCreate ? 'Menyimpan...' : `Simpan ${draftRows.length} Muatan` }}
        </button>
      </template>
    </AdminModal>

    <!-- Modal Edit Muatan -->
    <AdminModal
      :open="editModalOpen"
      title="Edit Catatan Muatan"
      size="md"
      @close="editModalOpen = false"
    >
      <div v-if="editError" class="mb-4 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-[12.5px] font-medium text-red-700">
        {{ editError }}
      </div>
      <div class="space-y-3.5">
        <div class="grid gap-3 sm:grid-cols-2">
          <label class="block">
            <span class="mb-1 block text-[11.5px] font-extrabold uppercase tracking-[0.12em] text-ink-soft">Tanggal</span>
            <input
              v-model="editForm.loadDate"
              type="date"
              class="w-full rounded-2xl border border-black/10 bg-[#f8faf8] px-3.5 py-2.5 text-[13px] font-semibold text-ink outline-none focus:border-brand focus:bg-white"
            />
          </label>
          <label class="block">
            <span class="mb-1 block text-[11.5px] font-extrabold uppercase tracking-[0.12em] text-ink-soft">Supir</span>
            <input
              v-model="editForm.driverName"
              list="driver-name-options"
              type="text"
              class="w-full rounded-2xl border border-black/10 bg-[#f8faf8] px-3.5 py-2.5 text-[13px] font-semibold text-ink outline-none focus:border-brand focus:bg-white"
            />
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

        <div class="grid gap-3 sm:grid-cols-2">
          <label class="block">
            <span class="mb-1 block text-[11.5px] font-extrabold uppercase tracking-[0.12em] text-ink-soft">Biaya Supir (Rp)</span>
            <input
              v-model="editForm.driverFee"
              type="text"
              inputmode="numeric"
              class="w-full rounded-2xl border border-black/10 bg-[#f8faf8] px-3.5 py-2.5 text-[13px] font-bold text-ink outline-none focus:border-brand focus:bg-white"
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

        <div class="grid gap-3 sm:grid-cols-2">
          <label class="block">
            <span class="mb-1 block text-[11.5px] font-extrabold uppercase tracking-[0.12em] text-ink-soft">No. Kontainer</span>
            <input
              v-model="editForm.containerNo"
              type="text"
              class="w-full rounded-2xl border border-black/10 bg-[#f8faf8] px-3.5 py-2.5 text-[13px] text-ink outline-none focus:border-brand focus:bg-white"
            />
          </label>
          <label class="block">
            <span class="mb-1 block text-[11.5px] font-extrabold uppercase tracking-[0.12em] text-ink-soft">Armada</span>
            <select
              v-model="editForm.vehicleId"
              class="w-full rounded-2xl border border-black/10 bg-[#f8faf8] px-3.5 py-2.5 text-[13px] text-ink outline-none focus:border-brand focus:bg-white"
            >
              <option value="">Tidak dipilih</option>
              <option v-for="v in vehicles" :key="v.id" :value="String(v.id)">
                {{ v.plateNumber }} — {{ v.name }}
              </option>
            </select>
          </label>
        </div>

        <label class="block">
          <span class="mb-1 block text-[11.5px] font-extrabold uppercase tracking-[0.12em] text-ink-soft">Catatan</span>
          <textarea
            v-model="editForm.notes"
            rows="2"
            class="w-full rounded-2xl border border-black/10 bg-[#f8faf8] px-3.5 py-2.5 text-[13px] text-ink outline-none focus:border-brand focus:bg-white"
          />
        </label>

        <!-- Drag & Drop Bukti Kontainer di Modal Edit -->
        <div>
          <span class="mb-1 block text-[11.5px] font-extrabold uppercase tracking-[0.12em] text-ink-soft">
            Bukti Foto Kontainer (Drag &amp; Drop)
          </span>
          <input
            ref="editFileInput"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple
            class="sr-only"
            :disabled="uploadingEditPhotos"
            @change="onEditFileChange"
          />
          <div
            class="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-4 py-5 text-center transition"
            :class="
              isDraggingEdit
                ? 'border-brand bg-brand-soft/70 text-brand-dark'
                : 'border-black/15 bg-[#f8faf8] text-ink-soft hover:border-brand/50 hover:bg-brand-soft/30'
            "
            @click="editFileInput?.click()"
            @dragenter.prevent="isDraggingEdit = true"
            @dragover.prevent="isDraggingEdit = true"
            @dragleave.prevent="isDraggingEdit = false"
            @drop.prevent="onEditDrop"
          >
            <Loader2 v-if="uploadingEditPhotos" class="h-6 w-6 animate-spin text-brand" />
            <ImagePlus v-else class="h-6 w-6 text-brand" />
            <p class="mt-1.5 text-[12.5px] font-extrabold text-ink">
              {{ uploadingEditPhotos ? 'Mengunggah foto...' : isDraggingEdit ? 'Lepaskan foto di sini...' : 'Seret & lepas foto kontainer atau klik untuk memilih' }}
            </p>
            <p class="mt-0.5 text-[11px] text-ink-soft">JPG, PNG, atau WebP · bisa beberapa foto sekaligus</p>
          </div>

          <div v-if="editPhotos.length" class="mt-2.5 grid grid-cols-3 gap-2 sm:grid-cols-4">
            <div
              v-for="photo in editPhotos"
              :key="photo.id"
              class="relative overflow-hidden rounded-xl border border-black/10 bg-[#f8faf8]"
            >
              <a :href="photo.photoUrl" target="_blank" rel="noopener noreferrer" class="block">
                <img :src="photo.photoUrl" :alt="photo.fileName" class="h-20 w-full object-cover" />
              </a>
              <button
                type="button"
                class="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-red-600 text-white shadow hover:bg-red-700"
                title="Hapus foto"
                @click="deletePhotoTarget = photo"
              >
                <X class="h-3 w-3" />
              </button>
            </div>
          </div>
        </div>
      </div>

      <template #footer>
        <button
          type="button"
          class="rounded-full border border-black/10 bg-white px-5 py-2.5 text-[12.5px] font-bold text-ink-soft"
          @click="editModalOpen = false"
        >
          Batal
        </button>
        <button
          type="button"
          class="rounded-full bg-brand px-6 py-2.5 text-[12.5px] font-bold text-white hover:bg-brand-dark disabled:opacity-60"
          :disabled="savingEdit"
          @click="submitEdit"
        >
          {{ savingEdit ? 'Menyimpan...' : 'Simpan Perubahan' }}
        </button>
      </template>
    </AdminModal>

    <!-- Modal Galeri & Drag-and-Drop Bukti Kontainer -->
    <AdminModal
      :open="Boolean(galleryLoad)"
      :title="`Bukti Kontainer · ${galleryLoad?.containerNo || galleryLoad?.destination || ''}`"
      :description="galleryLoad ? `${galleryLoad.driverName} · ${formatDateId(galleryLoad.loadDate)} · ${galleryLoad.containerSize} ${galleryLoad.destination}` : ''"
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

        <div
          class="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-5 py-7 text-center transition"
          :class="
            isDraggingGallery
              ? 'border-brand bg-brand-soft/80 text-brand-dark'
              : 'border-black/15 bg-[#f8faf8] text-ink-soft hover:border-brand/50 hover:bg-brand-soft/30'
          "
          @click="galleryFileInput?.click()"
          @dragenter.prevent="isDraggingGallery = true"
          @dragover.prevent="isDraggingGallery = true"
          @dragleave.prevent="isDraggingGallery = false"
          @drop.prevent="onGalleryDrop"
        >
          <Loader2 v-if="uploadingGallery" class="h-7 w-7 animate-spin text-brand" />
          <ImagePlus v-else class="h-7 w-7 text-brand" />
          <p class="mt-2 text-[13px] font-extrabold text-ink">
            {{ uploadingGallery ? 'Mengunggah foto ke Cloudflare R2...' : isDraggingGallery ? 'Lepaskan foto untuk langsung mengunggah...' : 'Drag & drop foto bukti kontainer di sini' }}
          </p>
          <p class="mt-0.5 text-[11.5px] text-ink-soft">
            atau klik untuk memilih gambar (JPG, PNG, WebP · otomatis dikompresi)
          </p>
        </div>

        <div v-if="galleryLoad?.photos?.length" class="grid gap-3 sm:grid-cols-2">
          <article
            v-for="photo in galleryLoad.photos"
            :key="photo.id"
            class="overflow-hidden rounded-2xl border border-black/[0.08] bg-[#f8faf8]"
          >
            <a :href="photo.photoUrl" target="_blank" rel="noopener noreferrer" class="block">
              <img :src="photo.photoUrl" :alt="photo.fileName" class="h-52 w-full object-cover" />
            </a>
            <div class="flex items-center justify-between gap-2 px-3.5 py-2.5 text-[12px]">
              <span class="truncate font-semibold text-ink-soft">{{ photo.fileName || 'Bukti Kontainer' }}</span>
              <div class="flex items-center gap-2.5">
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

        <p v-else class="py-4 text-center text-[13px] text-ink-soft">
          Belum ada foto bukti kontainer untuk muatan ini.
        </p>
      </div>
    </AdminModal>

    <!-- Konfirmasi Hapus Foto -->
    <AdminConfirm
      :open="Boolean(deletePhotoTarget)"
      title="Hapus foto bukti?"
      message="Foto bukti kontainer ini akan dihapus permanen dari penyimpanan."
      confirm-label="Ya, Hapus"
      :busy="deletingPhoto"
      @cancel="deletePhotoTarget = null"
      @confirm="confirmDeletePhoto"
    />

    <!-- Konfirmasi Hapus -->
    <AdminConfirm
      :open="Boolean(deleteTarget)"
      title="Hapus catatan muatan?"
      :message="deleteTarget ? `Muatan ${deleteTarget.driverName} — ${deleteTarget.containerSize} ${deleteTarget.destination} (${formatRupiah(deleteTarget.driverFee)}) akan dihapus permanen.` : ''"
      confirm-label="Ya, Hapus"
      :busy="deleting"
      @cancel="deleteTarget = null"
      @confirm="confirmDelete"
    />
  </div>
</template>
