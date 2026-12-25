<script setup lang="ts">
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  Clock,
  ExternalLink,
  Loader2,
  MapPin,
  RefreshCw,
  Send,
  Truck,
} from 'lucide-vue-next'
import {
  buildGoogleMapsUrl,
  formatProofTimestamp,
  IDEAL_GPS_ACCURACY_METERS,
  MAX_GPS_ACCURACY_METERS,
  PROOF_STAGE_BADGE_CLASSES,
  PROOF_STAGE_LABELS,
  PROOF_STAGES,
  type ProofStage,
  type PublicProofJobView,
} from '#shared/proofs'

definePageMeta({ layout: false })
useSeoMeta({
  title: 'Kirim Bukti Foto Kontainer · TJMK',
  robots: 'noindex, nofollow',
})

const route = useRoute()
const token = computed(() => String(route.params.token || ''))

const { data, pending, error, refresh } = await useFetch<PublicProofJobView>(
  () => `/api/proofs/${token.value}`,
  { key: computed(() => `driver-proof-${token.value}`) },
)

const job = computed(() => data.value ?? null)

/* ---------------- GPS Presisi (WAJIB) ---------------- */
type GpsState = 'idle' | 'loading' | 'ready' | 'imprecise' | 'denied' | 'unsupported'
const gpsState = ref<GpsState>('idle')
const gpsError = ref('')
const gps = reactive({
  latitude: 0,
  longitude: 0,
  accuracy: 0,
  timestamp: '',
})

const hasValidGps = computed(
  () =>
    gpsState.value === 'ready'
    && gps.accuracy > 0
    && gps.accuracy <= MAX_GPS_ACCURACY_METERS
    && !(gps.latitude === 0 && gps.longitude === 0),
)

const isIdealGps = computed(() => gps.accuracy > 0 && gps.accuracy <= IDEAL_GPS_ACCURACY_METERS)

const mapsUrl = computed(() =>
  hasValidGps.value ? buildGoogleMapsUrl(gps.latitude, gps.longitude) : '',
)

const requestLocation = () => {
  if (!import.meta.client) return
  if (!('geolocation' in navigator)) {
    gpsState.value = 'unsupported'
    gpsError.value = 'Browser HP Anda tidak mendukung GPS / Geolokasi.'
    return
  }

  gpsState.value = 'loading'
  gpsError.value = ''

  navigator.geolocation.getCurrentPosition(
    (position) => {
      gps.latitude = Number(position.coords.latitude.toFixed(6))
      gps.longitude = Number(position.coords.longitude.toFixed(6))
      gps.accuracy = Math.round(position.coords.accuracy || 0)
      gps.timestamp = new Date(position.timestamp || Date.now()).toISOString()

      if (gps.accuracy > MAX_GPS_ACCURACY_METERS) {
        gpsState.value = 'imprecise'
        gpsError.value = `Akurasi lokasi saat ini ±${gps.accuracy} meter (batas maksimal ±${MAX_GPS_ACCURACY_METERS} m). Pindah ke area terbuka lalu tekan Perbarui Lokasi.`
      } else {
        gpsState.value = 'ready'
        gpsError.value = ''
      }
    },
    (err) => {
      gpsState.value = 'denied'
      if (err.code === err.PERMISSION_DENIED) {
        gpsError.value = 'Izin lokasi ditolak. Wajib aktifkan izin Lokasi (Precise/Presisi) di pengaturan browser HP Anda untuk mengirim bukti foto.'
      } else if (err.code === err.POSITION_UNAVAILABLE) {
        gpsError.value = 'Sinyal GPS tidak tersedia. Pastikan GPS/Lokasi HP sudah menyala.'
      } else {
        gpsError.value = 'Waktu pencarian lokasi habis. Coba tekan Perbarui Lokasi lagi di area terbuka.'
      }
    },
    {
      enableHighAccuracy: true,
      timeout: 20000,
      maximumAge: 0,
    },
  )
}

onMounted(() => {
  requestLocation()
})

/* ---------------- Form & Kompresi + Watermark Foto ---------------- */
const stage = ref<ProofStage>('muat_segel')
const notes = ref('')
const rawFile = ref<File | null>(null)
const processedBlob = ref<Blob | null>(null)
const previewUrl = ref('')
const capturedAt = ref('')
const processing = ref(false)
const uploading = ref(false)
const uploadError = ref('')
const uploadSuccess = ref('')
const fileInput = ref<HTMLInputElement | null>(null)

const clearSelectedPhoto = () => {
  if (previewUrl.value) URL.revokeObjectURL(previewUrl.value)
  previewUrl.value = ''
  processedBlob.value = null
  rawFile.value = null
  capturedAt.value = ''
  if (fileInput.value) fileInput.value.value = ''
}

const loadImageFromFile = (file: File): Promise<HTMLImageElement> =>
  new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      URL.revokeObjectURL(url)
      resolve(img)
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('Gagal membaca file gambar.'))
    }
    img.src = url
  })

/** Kompres gambar & bubuhi watermark permanen (No. Kontainer, Tahap, Waktu, GPS). */
const processAndWatermark = async (file: File, photoTimeIso: string) => {
  processing.value = true
  uploadError.value = ''
  try {
    const img = await loadImageFromFile(file)
    const maxWidth = 1280
    const scale = img.width > maxWidth ? maxWidth / img.width : 1
    const width = Math.round(img.width * scale)
    const height = Math.round(img.height * scale)

    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('Canvas tidak tersedia di browser ini.')

    ctx.drawImage(img, 0, 0, width, height)

    // Strip watermark gelap di bagian bawah foto
    const fontSize = Math.max(Math.round(width * 0.022), 14)
    const lineHeight = Math.round(fontSize * 1.42)
    const padX = Math.round(width * 0.028)
    const padY = Math.round(fontSize * 0.9)

    const lines = [
      `KONTAINER: ${job.value?.containerNo || '-'}  ·  ${PROOF_STAGE_LABELS[stage.value].toUpperCase()}`,
      `WAKTU: ${formatProofTimestamp(photoTimeIso)}`,
      `GPS: ${gps.latitude.toFixed(6)}, ${gps.longitude.toFixed(6)} (±${gps.accuracy}m)`,
      ...(job.value?.driverName ? [`SOPIR: ${job.value.driverName}${job.value.vehiclePlateNumber ? ` · ${job.value.vehiclePlateNumber}` : ''}`] : []),
    ]

    const barHeight = padY * 2 + lines.length * lineHeight
    const barY = height - barHeight

    ctx.fillStyle = 'rgba(10, 26, 17, 0.78)'
    ctx.fillRect(0, barY, width, barHeight)

    // Aksen garis hijau brand di atas strip watermark
    ctx.fillStyle = '#00b353'
    ctx.fillRect(0, barY, width, Math.max(Math.round(width * 0.004), 3))

    ctx.textBaseline = 'top'
    lines.forEach((line, idx) => {
      ctx.font = idx === 0
        ? `800 ${fontSize}px system-ui, -apple-system, sans-serif`
        : `600 ${Math.round(fontSize * 0.9)}px system-ui, -apple-system, sans-serif`
      ctx.fillStyle = idx === 0 ? '#7ef2ae' : '#ffffff'
      ctx.fillText(line, padX, barY + padY + idx * lineHeight)
    })

    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (result) => (result ? resolve(result) : reject(new Error('Gagal mengompres foto.'))),
        'image/jpeg',
        0.82,
      )
    })

    if (previewUrl.value) URL.revokeObjectURL(previewUrl.value)
    processedBlob.value = blob
    previewUrl.value = URL.createObjectURL(blob)
  } catch (err) {
    uploadError.value = err instanceof Error ? err.message : 'Gagal memproses foto.'
    clearSelectedPhoto()
  } finally {
    processing.value = false
  }
}

const onFileChange = async (event: Event) => {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return
  if (!hasValidGps.value) {
    uploadError.value = 'Aktifkan lokasi presisi (GPS) terlebih dahulu sebelum memotret.'
    input.value = ''
    return
  }
  uploadSuccess.value = ''
  rawFile.value = file
  capturedAt.value = new Date().toISOString()
  await processAndWatermark(file, capturedAt.value)
}

// Perbarui watermark jika tahap diubah setelah foto dipilih
watch(stage, async () => {
  if (rawFile.value && capturedAt.value && hasValidGps.value) {
    await processAndWatermark(rawFile.value, capturedAt.value)
  }
})

const canSubmit = computed(
  () =>
    job.value?.status === 'aktif'
    && hasValidGps.value
    && Boolean(processedBlob.value)
    && !processing.value
    && !uploading.value,
)

const handleUpload = async () => {
  if (!canSubmit.value || !processedBlob.value) return
  uploading.value = true
  uploadError.value = ''
  uploadSuccess.value = ''
  try {
    const fd = new FormData()
    fd.append('photo', processedBlob.value, 'bukti-kontainer.jpg')
    fd.append('stage', stage.value)
    fd.append('latitude', String(gps.latitude))
    fd.append('longitude', String(gps.longitude))
    fd.append('accuracyMeters', String(gps.accuracy))
    fd.append('capturedAt', capturedAt.value || new Date().toISOString())
    fd.append('notes', notes.value.trim())

    await $fetch(`/api/proofs/${token.value}/upload`, {
      method: 'POST',
      body: fd,
    })

    uploadSuccess.value = `Bukti foto "${PROOF_STAGE_LABELS[stage.value]}" berhasil dikirim beserta waktu dan lokasi GPS!`
    notes.value = ''
    clearSelectedPhoto()
    await refresh()
  } catch (err) {
    uploadError.value = getApiErrorMessage(err, 'Gagal mengirim bukti foto. Periksa koneksi internet Anda.')
  } finally {
    uploading.value = false
  }
}
</script>

<template>
  <div class="min-h-screen bg-[#eef4ef] px-4 py-6 text-ink">
    <div class="mx-auto w-full max-w-md space-y-4">
      <!-- Header Brand -->
      <header class="flex items-center justify-between rounded-2xl bg-ink px-5 py-4 text-white shadow-sm">
        <div>
          <p class="font-display text-[22px] font-extrabold leading-none tracking-[-0.05em]">
            trijaya<span class="text-brand">.</span>
          </p>
          <p class="mt-1 text-[11px] font-semibold text-white/65">Bukti Foto Kontainer (Sopir)</p>
        </div>
        <span class="flex h-10 w-10 items-center justify-center rounded-xl bg-brand text-white">
          <Camera class="h-5 w-5" :stroke-width="2.2" />
        </span>
      </header>

      <!-- Loading / Error -->
      <div v-if="pending && !data" class="admin-card p-8 text-center">
        <Loader2 class="mx-auto h-7 w-7 animate-spin text-brand" />
        <p class="mt-3 text-[13px] font-semibold text-ink-soft">Memuat data tugas kontainer...</p>
      </div>

      <div v-else-if="error || !job" class="admin-card p-6 text-center">
        <AlertTriangle class="mx-auto h-10 w-10 text-amber-500" />
        <h1 class="mt-3 font-display text-[18px] font-extrabold text-ink">Tautan tidak ditemukan</h1>
        <p class="mt-1.5 text-[13px] text-ink-soft">
          Tautan bukti foto kontainer tidak valid atau sudah dihapus oleh admin.
        </p>
      </div>

      <template v-else>
        <!-- Info Kontainer -->
        <section class="admin-card p-5">
          <div class="flex items-start justify-between gap-3">
            <div>
              <p class="text-[10px] font-extrabold uppercase tracking-[0.16em] text-ink-mute">Nomor Kontainer</p>
              <h1 class="mt-1 font-display text-[22px] font-extrabold tracking-[-0.02em] text-ink">
                {{ job.containerNo }}
              </h1>
            </div>
            <span
              class="admin-badge"
              :class="job.status === 'aktif' ? 'bg-brand-soft text-brand-dark' : 'bg-black/[0.06] text-ink-soft'"
            >
              {{ job.status === 'aktif' ? 'Aktif' : 'Selesai' }}
            </span>
          </div>

          <div class="mt-3 grid grid-cols-2 gap-2.5 rounded-2xl bg-cream p-3.5 text-[12px]">
            <div v-if="job.vehiclePlateNumber">
              <p class="text-ink-mute">Armada</p>
              <p class="font-extrabold text-ink">{{ job.vehiclePlateNumber }}</p>
            </div>
            <div v-if="job.driverName">
              <p class="text-ink-mute">Sopir</p>
              <p class="font-extrabold text-ink">{{ job.driverName }}</p>
            </div>
            <div v-if="job.customerName" class="col-span-2">
              <p class="text-ink-mute">Pelanggan</p>
              <p class="font-bold text-ink">{{ job.customerName }}</p>
            </div>
            <div v-if="job.origin || job.destination" class="col-span-2">
              <p class="text-ink-mute">Rute</p>
              <p class="inline-flex items-center gap-1.5 font-bold text-ink">
                <Truck class="h-3.5 w-3.5 text-brand" />
                {{ job.origin || '-' }} → {{ job.destination || '-' }}
              </p>
            </div>
          </div>
          <p v-if="job.notes" class="mt-3 text-[12px] text-ink-soft">{{ job.notes }}</p>
        </section>

        <!-- Tugas Selesai Notice -->
        <div
          v-if="job.status !== 'aktif'"
          class="rounded-2xl border border-black/10 bg-white px-5 py-4 text-center text-[13px] font-bold text-ink-soft"
        >
          Tugas kontainer ini sudah ditandai selesai. Unggahan baru ditutup.
        </div>

        <!-- Status GPS Wajib -->
        <section v-else class="admin-card p-5">
          <div class="flex items-start justify-between gap-3">
            <div class="flex items-start gap-2.5">
              <span
                class="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
                :class="hasValidGps ? 'bg-brand-soft text-brand' : gpsState === 'loading' ? 'bg-cream text-ink-soft' : 'bg-[#fdecec] text-[#b42318]'"
              >
                <Loader2 v-if="gpsState === 'loading'" class="h-4 w-4 animate-spin" />
                <MapPin v-else class="h-4 w-4" :stroke-width="2.3" />
              </span>
              <div>
                <p class="text-[13px] font-extrabold text-ink">
                  <template v-if="gpsState === 'loading'">Mencari sinyal GPS presisi...</template>
                  <template v-else-if="hasValidGps">
                    Lokasi Presisi Aktif (±{{ gps.accuracy }}m)
                  </template>
                  <template v-else>Lokasi GPS Wajib Diizinkan</template>
                </p>
                <p v-if="hasValidGps" class="mt-0.5 text-[11.5px] font-semibold text-ink-soft">
                  {{ gps.latitude.toFixed(6) }}, {{ gps.longitude.toFixed(6) }}
                  <span v-if="isIdealGps" class="text-brand-dark">· Sangat akurat</span>
                </p>
                <p v-else-if="gpsError" class="mt-0.5 text-[11.5px] leading-relaxed text-[#b42318]">
                  {{ gpsError }}
                </p>
                <p v-else class="mt-0.5 text-[11.5px] text-ink-soft">
                  Aktifkan GPS dan izinkan lokasi presisi agar foto bisa dikirim.
                </p>
              </div>
            </div>
            <button
              type="button"
              class="admin-btn admin-btn--soft admin-btn--sm shrink-0"
              :disabled="gpsState === 'loading'"
              @click="requestLocation"
            >
              <RefreshCw class="h-3.5 w-3.5" :class="gpsState === 'loading' ? 'animate-spin' : ''" />
            </button>
          </div>

          <a
            v-if="mapsUrl"
            :href="mapsUrl"
            target="_blank"
            rel="noopener noreferrer"
            class="mt-3 inline-flex items-center gap-1.5 text-[11.5px] font-bold text-brand hover:text-ink"
          >
            <span>Cek titik lokasi di Google Maps</span>
            <ExternalLink class="h-3 w-3" />
          </a>

          <!-- Panduan jika izin ditolak -->
          <div
            v-if="gpsState === 'denied' || gpsState === 'imprecise'"
            class="mt-3 rounded-xl bg-amber-50 p-3 text-[11.5px] leading-relaxed text-amber-900"
          >
            <strong>Tips di HP:</strong> Pastikan mode <em>GPS / Lokasi</em> aktif dan pilih izin <strong>"Lokasi Presisi / Precise Location"</strong> pada pengaturan browser (ikon gembok di sebelah alamat web), lalu tekan tombol muat ulang lokasi di atas.
          </div>
        </section>

        <!-- Form Upload Foto -->
        <section v-if="job.status === 'aktif'" class="admin-card space-y-4 p-5">
          <div>
            <label for="proof-stage" class="admin-label">Tahap Foto *</label>
            <select id="proof-stage" v-model="stage" class="admin-input" :disabled="uploading">
              <option v-for="st in PROOF_STAGES" :key="st" :value="st">
                {{ PROOF_STAGE_LABELS[st] }}
              </option>
            </select>
          </div>

          <div>
            <span class="admin-label">Ambil Foto Kontainer *</span>
            <input
              ref="fileInput"
              type="file"
              accept="image/*"
              capture="environment"
              class="sr-only"
              :disabled="!hasValidGps || uploading || processing"
              @change="onFileChange"
            />

            <button
              v-if="!previewUrl"
              type="button"
              class="flex w-full flex-col items-center justify-center rounded-2xl border-2 border-dashed px-5 py-8 text-center transition"
              :class="
                hasValidGps
                  ? 'border-brand/40 bg-brand-soft/40 text-brand-dark hover:bg-brand-soft/70'
                  : 'cursor-not-allowed border-black/10 bg-cream text-ink-mute'
              "
              :disabled="!hasValidGps || processing"
              @click="fileInput?.click()"
            >
              <Loader2 v-if="processing" class="h-8 w-8 animate-spin" />
              <Camera v-else class="h-8 w-8" :stroke-width="2" />
              <span class="mt-2.5 text-[14px] font-extrabold">
                {{ processing ? 'Memproses & memberi watermark...' : hasValidGps ? 'Buka Kamera / Ambil Foto' : 'Tunggu Lokasi Presisi Aktif' }}
              </span>
              <span class="mt-1 text-[11.5px] opacity-80">
                Waktu &amp; koordinat GPS otomatis tertera di foto
              </span>
            </button>

            <div v-else class="space-y-2.5">
              <img :src="previewUrl" alt="Pratinjau bukti foto kontainer" class="w-full rounded-2xl border border-black/10 object-cover" />
              <div class="flex items-center justify-between text-[11.5px] text-ink-soft">
                <span class="inline-flex items-center gap-1 font-semibold">
                  <Clock class="h-3.5 w-3.5 text-brand" />
                  {{ formatProofTimestamp(capturedAt) }}
                </span>
                <button
                  type="button"
                  class="font-extrabold text-brand hover:underline"
                  :disabled="uploading"
                  @click="clearSelectedPhoto"
                >
                  Foto Ulang
                </button>
              </div>
            </div>
          </div>

          <div>
            <label for="proof-notes" class="admin-label">Catatan (opsional)</label>
            <textarea
              id="proof-notes"
              v-model="notes"
              rows="2"
              class="admin-input resize-y"
              maxlength="500"
              :disabled="uploading"
              placeholder="Contoh: Segel utuh no. ABC123, sudah tiba di gudang tujuan..."
            />
          </div>

          <p
            v-if="uploadError"
            class="rounded-xl border border-red-100 bg-red-50 px-3.5 py-2.5 text-[12.5px] font-semibold text-red-700"
            role="alert"
          >
            {{ uploadError }}
          </p>
          <p
            v-if="uploadSuccess"
            class="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-[12.5px] font-semibold text-emerald-800"
          >
            <CheckCircle2 class="mt-0.5 h-4 w-4 shrink-0" />
            <span>{{ uploadSuccess }}</span>
          </p>

          <button
            type="button"
            class="admin-btn admin-btn--brand w-full !h-12 text-[14px]"
            :disabled="!canSubmit"
            @click="handleUpload"
          >
            <Loader2 v-if="uploading" class="h-4 w-4 animate-spin" />
            <Send v-else class="h-4 w-4" :stroke-width="2.2" />
            <span>{{ uploading ? 'Mengirim bukti foto...' : 'Kirim Bukti Foto' }}</span>
          </button>
        </section>

        <!-- Riwayat Foto yang Sudah Terkirim -->
        <section v-if="job.photos.length" class="admin-card p-5">
          <h2 class="font-display text-[15px] font-extrabold text-ink">
            Foto Terkirim ({{ job.photos.length }})
          </h2>
          <div class="mt-3 space-y-3">
            <article v-for="photo in job.photos" :key="photo.id" class="overflow-hidden rounded-2xl border border-black/[0.06] bg-cream">
              <img :src="photo.photoUrl" :alt="PROOF_STAGE_LABELS[photo.stage]" class="w-full object-cover" loading="lazy" />
              <div class="space-y-1.5 p-3 text-[11.5px]">
                <span class="admin-badge" :class="PROOF_STAGE_BADGE_CLASSES[photo.stage]">
                  {{ PROOF_STAGE_LABELS[photo.stage] }}
                </span>
                <p class="font-semibold text-ink">{{ formatProofTimestamp(photo.capturedAt) }}</p>
                <a
                  :href="buildGoogleMapsUrl(photo.latitude, photo.longitude)"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="inline-flex items-center gap-1 font-bold text-brand hover:underline"
                >
                  <MapPin class="h-3 w-3" />
                  {{ photo.latitude.toFixed(6) }}, {{ photo.longitude.toFixed(6) }} (±{{ photo.accuracyMeters }}m)
                </a>
                <p v-if="photo.notes" class="text-ink-soft">{{ photo.notes }}</p>
              </div>
            </article>
          </div>
        </section>
      </template>
    </div>
  </div>
</template>
