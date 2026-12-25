<script setup lang="ts">
import {
  Camera,
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  Eye,
  MapPin,
  MessageCircle,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Trash2,
  Truck,
} from 'lucide-vue-next'
import { formatPhoneForWa } from '~/utils/format'
import type { VehicleRecord } from '#shared/expenses'
import {
  buildCustomerProofWhatsappMessage,
  buildDriverProofWhatsappMessage,
  buildGoogleMapsUrl,
  formatProofTimestamp,
  PROOF_STAGE_BADGE_CLASSES,
  PROOF_STAGE_LABELS,
  type ProofJobRecord,
  type ProofPhotoRecord,
} from '#shared/proofs'

useHead({ title: 'Bukti Kontainer · Admin Trijaya Mandiri' })
definePageMeta({ layout: 'admin', middleware: 'auth' })

const toast = useAdminToast()
const requestUrl = useRequestURL()
const runtimeConfig = useRuntimeConfig()

const [jobsRes, vehiclesRes, settingsRes] = await Promise.all([
  useFetch<ProofJobRecord[]>('/api/admin/proofs', { key: 'admin-proofs-page' }),
  useFetch<VehicleRecord[]>('/api/admin/vehicles', { key: 'admin-proofs-vehicles' }),
  useFetch<Record<string, string>>('/api/admin/settings', { key: 'admin-proofs-settings' }),
])

const { data, pending, error, refresh } = jobsRes
const jobs = computed(() => data.value ?? [])
const vehicles = computed(() => vehiclesRes.data.value ?? [])
const companyName = computed(() => settingsRes.data.value?.companyName || 'PT Trijaya Mandiri Khatulistiwa')

const search = ref('')
const statusFilter = ref<'all' | 'aktif' | 'selesai'>('all')

const filtered = computed(() => {
  const term = search.value.trim().toLowerCase()
  return jobs.value.filter((j) => {
    if (statusFilter.value !== 'all' && j.status !== statusFilter.value) return false
    if (!term) return true
    return [j.containerNo, j.vehiclePlateNumber, j.driverName, j.customerName, j.origin, j.destination]
      .filter(Boolean)
      .some((v) => String(v).toLowerCase().includes(term))
  })
})

const originUrl = computed(() => {
  const configured = String(runtimeConfig.public.siteUrl || '').trim().replace(/\/+$/, '')
  if (configured) return configured
  if (import.meta.client) return window.location.origin
  return requestUrl.origin
})

const driverUploadUrl = (token: string) => `${originUrl.value}/bukti/${token}`
const customerViewUrl = (shareToken: string) => `${originUrl.value}/bukti/lihat/${shareToken}`

const copyText = async (text: string, label: string) => {
  try {
    await navigator.clipboard.writeText(text)
    toast.success(`${label} berhasil disalin.`)
  } catch {
    toast.error(`Gagal menyalin ${label}.`)
  }
}

const sendDriverWa = (job: ProofJobRecord) => {
  const phone = formatPhoneForWa(job.driverPhone)
  const msg = buildDriverProofWhatsappMessage(job, driverUploadUrl(job.token), companyName.value)
  const url = phone
    ? `https://wa.me/${phone}?text=${encodeURIComponent(msg)}`
    : `https://wa.me/?text=${encodeURIComponent(msg)}`
  window.open(url, '_blank', 'noopener,noreferrer')
}

const sendCustomerWa = (job: ProofJobRecord) => {
  const msg = buildCustomerProofWhatsappMessage(job, customerViewUrl(job.shareToken), companyName.value)
  window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, '_blank', 'noopener,noreferrer')
}

/* Modal Buat Tugas */
interface JobForm {
  containerNo: string
  vehicleId: string
  driverName: string
  driverPhone: string
  customerName: string
  origin: string
  destination: string
  notes: string
}

const emptyForm = (): JobForm => ({
  containerNo: '',
  vehicleId: '',
  driverName: '',
  driverPhone: '',
  customerName: '',
  origin: '',
  destination: '',
  notes: '',
})

const form = reactive<JobForm>(emptyForm())
const createOpen = ref(false)
const saving = ref(false)
const formError = ref('')

watch(
  () => form.vehicleId,
  (id) => {
    const v = vehicles.value.find((item) => String(item.id) === String(id))
    if (v?.driverName && !form.driverName) {
      form.driverName = v.driverName
    }
  },
)

const openCreate = () => {
  Object.assign(form, emptyForm())
  formError.value = ''
  createOpen.value = true
}

const createJob = async () => {
  if (saving.value) return
  saving.value = true
  formError.value = ''
  try {
    await $fetch('/api/admin/proofs', {
      method: 'POST',
      body: {
        containerNo: form.containerNo,
        vehicleId: form.vehicleId ? Number(form.vehicleId) : null,
        driverName: form.driverName,
        driverPhone: form.driverPhone,
        customerName: form.customerName,
        origin: form.origin,
        destination: form.destination,
        notes: form.notes,
      },
    })
    toast.success('Tugas bukti kontainer berhasil dibuat. Kirim tautan ke sopir!')
    createOpen.value = false
    await refresh()
  } catch (err) {
    if (isUnauthorizedError(err)) {
      await navigateTo('/admin/login')
      return
    }
    formError.value = getApiErrorMessage(err, 'Gagal membuat tugas bukti kontainer.')
  } finally {
    saving.value = false
  }
}

/* Status toggle */
const toggleStatus = async (job: ProofJobRecord) => {
  const nextStatus = job.status === 'aktif' ? 'selesai' : 'aktif'
  try {
    await $fetch(`/api/admin/proofs/${job.id}`, {
      method: 'PATCH',
      body: { status: nextStatus },
    })
    toast.success(nextStatus === 'selesai' ? 'Tugas ditandai selesai.' : 'Tugas dibuka kembali.')
    await refresh()
  } catch (err) {
    toast.error(getApiErrorMessage(err, 'Gagal memperbarui status tugas.'))
  }
}

/* Galeri modal */
const galleryJob = ref<ProofJobRecord | null>(null)
const deletePhotoTarget = ref<ProofPhotoRecord | null>(null)
const deletingPhoto = ref(false)

const confirmDeletePhoto = async () => {
  if (!deletePhotoTarget.value || deletingPhoto.value) return
  deletingPhoto.value = true
  try {
    await $fetch(`/api/admin/proofs/photos/${deletePhotoTarget.value.id}`, { method: 'DELETE' })
    toast.success('Foto bukti berhasil dihapus.')
    deletePhotoTarget.value = null
    await refresh()
    if (galleryJob.value) {
      galleryJob.value = jobs.value.find((j) => j.id === galleryJob.value!.id) || null
    }
  } catch (err) {
    toast.error(getApiErrorMessage(err, 'Gagal menghapus foto.'))
  } finally {
    deletingPhoto.value = false
  }
}

/* Hapus job */
const deleteJobTarget = ref<ProofJobRecord | null>(null)
const deletingJob = ref(false)

const confirmDeleteJob = async () => {
  if (!deleteJobTarget.value || deletingJob.value) return
  deletingJob.value = true
  try {
    await $fetch(`/api/admin/proofs/${deleteJobTarget.value.id}`, { method: 'DELETE' })
    toast.success(`Tugas kontainer ${deleteJobTarget.value.containerNo} berhasil dihapus.`)
    deleteJobTarget.value = null
    await refresh()
  } catch (err) {
    toast.error(getApiErrorMessage(err, 'Gagal menghapus tugas.'))
  } finally {
    deletingJob.value = false
  }
}
</script>

<template>
  <div>
    <AdminPageHeader
      eyebrow="Operasional & Armada"
      title="Bukti Foto Kontainer"
      description="Buat tautan khusus untuk sopir mengirim bukti foto kontainer lengkap dengan GPS presisi, waktu pengambilan, dan watermark otomatis."
    >
      <template #actions>
        <button type="button" class="admin-btn admin-btn--soft" :disabled="pending" @click="refresh()">
          <RefreshCw class="h-4 w-4" :class="pending ? 'animate-spin' : ''" :stroke-width="2.2" />
          <span>Muat ulang</span>
        </button>
        <button type="button" class="admin-btn admin-btn--brand" @click="openCreate">
          <Plus class="h-4 w-4" :stroke-width="2.4" />
          <span>Buat Tugas Kontainer</span>
        </button>
      </template>
    </AdminPageHeader>

    <div v-if="error && !data" class="admin-card flex items-center justify-between gap-4 p-6">
      <p class="text-sm font-extrabold text-ink">Gagal memuat data bukti kontainer.</p>
      <button type="button" class="admin-btn admin-btn--soft admin-btn--sm" @click="refresh()">Coba lagi</button>
    </div>

    <template v-else>
      <div class="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div class="inline-flex rounded-full border border-black/[0.06] bg-white p-1">
          <button
            v-for="tab in ([
              { id: 'all', label: 'Semua' },
              { id: 'aktif', label: 'Aktif' },
              { id: 'selesai', label: 'Selesai' },
            ] as const)"
            :key="tab.id"
            type="button"
            class="rounded-full px-3.5 py-1.5 text-[12px] font-extrabold transition"
            :class="statusFilter === tab.id ? 'bg-ink text-white' : 'text-ink-soft hover:text-ink'"
            @click="statusFilter = tab.id"
          >
            {{ tab.label }}
          </button>
        </div>

        <label class="relative block w-full sm:w-80">
          <Search class="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-mute" :stroke-width="2.2" />
          <input
            v-model="search"
            type="search"
            class="admin-input !h-10 !rounded-full !pl-10 text-[13px]"
            placeholder="Cari no. kontainer, sopir, pelanggan..."
          />
        </label>
      </div>

      <div v-if="pending && !data" class="grid gap-4 md:grid-cols-2">
        <div v-for="n in 2" :key="n" class="admin-card h-48 animate-pulse bg-white/70" />
      </div>

      <div v-else-if="!filtered.length" class="admin-card flex flex-col items-center px-6 py-14 text-center">
        <span class="flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-soft text-brand">
          <Camera class="h-6 w-6" :stroke-width="2" />
        </span>
        <h2 class="mt-4 font-display text-[19px] font-extrabold text-ink">
          {{ jobs.length ? 'Tidak ada tugas yang cocok' : 'Belum ada tugas bukti kontainer' }}
        </h2>
        <p class="mt-1.5 max-w-md text-[13px] text-ink-soft">
          Buat tugas kontainer pertama untuk mendapatkan link upload yang bisa dikirim ke WhatsApp sopir.
        </p>
        <button v-if="!jobs.length" type="button" class="admin-btn admin-btn--brand mt-5" @click="openCreate">
          <Plus class="h-4 w-4" :stroke-width="2.2" />
          <span>Buat Tugas Kontainer</span>
        </button>
      </div>

      <div v-else class="grid gap-4 lg:grid-cols-2">
        <article v-for="job in filtered" :key="job.id" class="admin-card flex flex-col p-5">
          <div class="flex items-start justify-between gap-3">
            <div>
              <div class="flex flex-wrap items-center gap-2">
                <h2 class="font-display text-[19px] font-extrabold tracking-[-0.02em] text-ink">
                  {{ job.containerNo }}
                </h2>
                <span
                  class="admin-badge"
                  :class="job.status === 'aktif' ? 'bg-brand-soft text-brand-dark' : 'bg-[#e8f3e6] text-[#3f6b3a]'"
                >
                  {{ job.status === 'aktif' ? 'Aktif' : 'Selesai' }}
                </span>
              </div>
              <p v-if="job.customerName" class="mt-0.5 text-[13px] font-semibold text-ink-soft">{{ job.customerName }}</p>
            </div>
            <span class="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-cream px-3 py-1 text-[12px] font-extrabold text-ink">
              <Camera class="h-3.5 w-3.5 text-brand" />
              {{ job.photoCount }} foto
            </span>
          </div>

          <div class="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[12.5px] text-ink-soft">
            <span v-if="job.vehiclePlateNumber" class="inline-flex items-center gap-1.5 font-bold text-ink">
              <Truck class="h-3.5 w-3.5 text-ink-mute" /> {{ job.vehiclePlateNumber }}
            </span>
            <span v-if="job.driverName">Sopir: <strong class="text-ink">{{ job.driverName }}</strong></span>
            <span v-if="job.origin || job.destination">{{ job.origin || '-' }} → {{ job.destination || '-' }}</span>
          </div>

          <!-- Thumbnail strip -->
          <div v-if="job.photos.length" class="mt-4 flex gap-2 overflow-x-auto pb-1 no-scrollbar">
            <button
              v-for="photo in job.photos.slice(0, 5)"
              :key="photo.id"
              type="button"
              class="relative h-16 w-20 shrink-0 overflow-hidden rounded-xl border border-black/10"
              @click="galleryJob = job"
            >
              <img :src="photo.photoUrl" :alt="PROOF_STAGE_LABELS[photo.stage]" class="h-full w-full object-cover" loading="lazy" />
            </button>
          </div>

          <!-- Actions: Link Sopir & Link Pelanggan -->
          <div class="mt-4 grid gap-2 sm:grid-cols-2">
            <div class="flex items-center gap-1.5 rounded-2xl bg-cream p-2">
              <button
                type="button"
                class="admin-btn admin-btn--soft admin-btn--sm flex-1"
                @click="copyText(driverUploadUrl(job.token), 'Link sopir')"
              >
                <Copy class="h-3.5 w-3.5" /> Link Sopir
              </button>
              <button
                type="button"
                class="admin-btn admin-btn--soft admin-btn--sm"
                title="Kirim ke WhatsApp Sopir"
                @click="sendDriverWa(job)"
              >
                <MessageCircle class="h-3.5 w-3.5 text-[#1f8a3d]" />
              </button>
            </div>
            <div class="flex items-center gap-1.5 rounded-2xl bg-cream p-2">
              <button
                type="button"
                class="admin-btn admin-btn--soft admin-btn--sm flex-1"
                @click="copyText(customerViewUrl(job.shareToken), 'Link pelanggan')"
              >
                <Copy class="h-3.5 w-3.5" /> Link Klien
              </button>
              <button
                type="button"
                class="admin-btn admin-btn--soft admin-btn--sm"
                title="Kirim galeri bukti ke WhatsApp Pelanggan"
                @click="sendCustomerWa(job)"
              >
                <MessageCircle class="h-3.5 w-3.5 text-brand" />
              </button>
            </div>
          </div>

          <div class="mt-auto flex flex-wrap items-center gap-2 border-t border-black/[0.06] pt-4">
            <button type="button" class="admin-btn admin-btn--soft admin-btn--sm" @click="galleryJob = job">
              <Eye class="h-3.5 w-3.5" /> Lihat Foto ({{ job.photoCount }})
            </button>
            <a
              :href="driverUploadUrl(job.token)"
              target="_blank"
              rel="noopener noreferrer"
              class="admin-btn admin-btn--soft admin-btn--sm"
              title="Buka halaman upload sopir"
            >
              <ExternalLink class="h-3.5 w-3.5" /> Upload
            </a>
            <div class="ml-auto flex items-center gap-1.5">
              <button
                type="button"
                class="admin-btn admin-btn--soft admin-btn--sm"
                :title="job.status === 'aktif' ? 'Tandai selesai' : 'Buka kembali'"
                @click="toggleStatus(job)"
              >
                <CheckCircle2 v-if="job.status === 'aktif'" class="h-3.5 w-3.5 text-brand" />
                <RotateCcw v-else class="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                class="admin-btn admin-btn--danger admin-btn--sm"
                title="Hapus tugas"
                @click="deleteJobTarget = job"
              >
                <Trash2 class="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </article>
      </div>
    </template>

    <!-- Modal Buat Tugas -->
    <AdminModal
      :open="createOpen"
      title="Buat Tugas Bukti Kontainer"
      description="Setelah disimpan, kirim tautan upload ke sopir lewat WhatsApp."
      size="md"
      @close="createOpen = false"
    >
      <form id="proof-job-form" class="space-y-4" @submit.prevent="createJob">
        <div>
          <label for="pj-container" class="admin-label">Nomor Kontainer *</label>
          <input
            id="pj-container"
            v-model="form.containerNo"
            type="text"
            class="admin-input uppercase"
            maxlength="60"
            required
            :disabled="saving"
            placeholder="Contoh: MRKU 123456 7"
          />
        </div>
        <div class="grid gap-4 sm:grid-cols-2">
          <div>
            <label for="pj-vehicle" class="admin-label">Armada (opsional)</label>
            <select id="pj-vehicle" v-model="form.vehicleId" class="admin-input" :disabled="saving">
              <option value="">Pilih armada...</option>
              <option v-for="v in vehicles" :key="v.id" :value="String(v.id)">
                {{ v.plateNumber }} — {{ v.name }}
              </option>
            </select>
          </div>
          <div>
            <label for="pj-customer" class="admin-label">Pelanggan</label>
            <input id="pj-customer" v-model="form.customerName" type="text" class="admin-input" maxlength="190" :disabled="saving" placeholder="PT Contoh" />
          </div>
          <div>
            <label for="pj-driver" class="admin-label">Nama Sopir</label>
            <input id="pj-driver" v-model="form.driverName" type="text" class="admin-input" maxlength="120" :disabled="saving" placeholder="Nama sopir" />
          </div>
          <div>
            <label for="pj-phone" class="admin-label">WhatsApp Sopir</label>
            <input id="pj-phone" v-model="form.driverPhone" type="tel" class="admin-input" maxlength="40" :disabled="saving" placeholder="0812xxxxxxxx" />
          </div>
          <div>
            <label for="pj-origin" class="admin-label">Asal</label>
            <input id="pj-origin" v-model="form.origin" type="text" class="admin-input" maxlength="160" :disabled="saving" placeholder="Pelabuhan Dwikora" />
          </div>
          <div>
            <label for="pj-dest" class="admin-label">Tujuan</label>
            <input id="pj-dest" v-model="form.destination" type="text" class="admin-input" maxlength="160" :disabled="saving" placeholder="Sintang" />
          </div>
        </div>
        <div>
          <label for="pj-notes" class="admin-label">Instruksi / Catatan</label>
          <textarea id="pj-notes" v-model="form.notes" rows="2" class="admin-input resize-y" maxlength="1000" :disabled="saving" placeholder="Mohon foto nomor segel dan kondisi pintu kontainer..." />
        </div>
        <p v-if="formError" class="rounded-2xl border border-red-100 bg-red-50 px-4 py-3 text-[13px] font-semibold text-red-700">
          {{ formError }}
        </p>
      </form>
      <template #footer>
        <button type="button" class="admin-btn admin-btn--soft" :disabled="saving" @click="createOpen = false">Batal</button>
        <button type="submit" form="proof-job-form" class="admin-btn admin-btn--brand" :disabled="saving">
          {{ saving ? 'Menyimpan...' : 'Buat Tugas' }}
        </button>
      </template>
    </AdminModal>

    <!-- Modal Galeri Foto -->
    <AdminModal
      :open="!!galleryJob"
      :title="`Galeri · ${galleryJob?.containerNo || ''}`"
      :description="galleryJob ? `${galleryJob.photoCount} foto dokumentasi beserta waktu & koordinat GPS presisi.` : ''"
      size="lg"
      @close="galleryJob = null"
    >
      <div v-if="!galleryJob?.photos?.length" class="py-10 text-center text-[13px] text-ink-soft">
        Belum ada foto yang dikirim sopir untuk kontainer ini.
      </div>
      <div v-else class="grid gap-4 sm:grid-cols-2">
        <article v-for="photo in galleryJob.photos" :key="photo.id" class="overflow-hidden rounded-2xl border border-black/[0.08] bg-cream">
          <a :href="photo.photoUrl" target="_blank" rel="noopener noreferrer" class="block">
            <img :src="photo.photoUrl" :alt="PROOF_STAGE_LABELS[photo.stage]" class="h-56 w-full object-cover" />
          </a>
          <div class="space-y-1.5 p-3.5 text-[12px]">
            <div class="flex items-center justify-between gap-2">
              <span class="admin-badge" :class="PROOF_STAGE_BADGE_CLASSES[photo.stage]">
                {{ PROOF_STAGE_LABELS[photo.stage] }}
              </span>
              <button
                type="button"
                class="text-red-600 hover:text-red-800"
                title="Hapus foto"
                @click="deletePhotoTarget = photo"
              >
                <Trash2 class="h-4 w-4" />
              </button>
            </div>
            <p class="flex items-center gap-1.5 font-semibold text-ink">
              <Clock class="h-3.5 w-3.5 text-brand" />
              {{ formatProofTimestamp(photo.capturedAt) }}
            </p>
            <a
              :href="buildGoogleMapsUrl(photo.latitude, photo.longitude)"
              target="_blank"
              rel="noopener noreferrer"
              class="inline-flex items-center gap-1 font-bold text-brand hover:underline"
            >
              <MapPin class="h-3.5 w-3.5" />
              <span>{{ photo.latitude.toFixed(6) }}, {{ photo.longitude.toFixed(6) }} (±{{ photo.accuracyMeters }}m)</span>
              <ExternalLink class="h-3 w-3" />
            </a>
            <p v-if="photo.notes" class="text-ink-soft">{{ photo.notes }}</p>
          </div>
        </article>
      </div>
    </AdminModal>

    <AdminConfirm
      :open="!!deletePhotoTarget"
      title="Hapus foto bukti?"
      message="Foto ini akan dihapus permanen dari penyimpanan."
      :loading="deletingPhoto"
      @cancel="deletePhotoTarget = null"
      @confirm="confirmDeletePhoto"
    />

    <AdminConfirm
      :open="!!deleteJobTarget"
      title="Hapus tugas kontainer?"
      :message="`Tugas ${deleteJobTarget?.containerNo || ''} beserta seluruh ${deleteJobTarget?.photoCount || 0} foto bukti akan dihapus permanen.`"
      :loading="deletingJob"
      @cancel="deleteJobTarget = null"
      @confirm="confirmDeleteJob"
    />
  </div>
</template>
