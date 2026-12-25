<script setup lang="ts">
import {
  AlertTriangle,
  Camera,
  Clock,
  ExternalLink,
  Loader2,
  MapPin,
  Truck,
} from 'lucide-vue-next'
import {
  buildGoogleMapsUrl,
  formatProofTimestamp,
  PROOF_STAGE_BADGE_CLASSES,
  PROOF_STAGE_LABELS,
  type PublicProofJobView,
} from '#shared/proofs'

definePageMeta({ layout: false })
useSeoMeta({
  title: 'Dokumentasi Bukti Kontainer · TJMK',
  robots: 'noindex, nofollow',
})

const route = useRoute()
const shareToken = computed(() => String(route.params.token || ''))

const { data, pending, error } = await useFetch<PublicProofJobView>(
  () => `/api/proofs/view/${shareToken.value}`,
  { key: computed(() => `customer-proof-${shareToken.value}`) },
)

const job = computed(() => data.value ?? null)
</script>

<template>
  <div class="min-h-screen bg-[#eef4ef] px-4 py-8 text-ink">
    <div class="mx-auto w-full max-w-3xl space-y-5">
      <header class="flex flex-wrap items-center justify-between gap-3 rounded-3xl bg-ink px-6 py-5 text-white shadow-sm">
        <div>
          <p class="font-display text-[26px] font-extrabold leading-none tracking-[-0.05em]">
            trijaya<span class="text-brand">.</span>
          </p>
          <p class="mt-1.5 text-[12px] font-semibold text-white/70">
            Dokumentasi Bukti Foto Kontainer · PT Trijaya Mandiri Khatulistiwa
          </p>
        </div>
        <span class="inline-flex items-center gap-1.5 rounded-full bg-brand px-3.5 py-1.5 text-[11px] font-extrabold uppercase tracking-[0.12em] text-white">
          <Camera class="h-3.5 w-3.5" />
          Bukti Resmi
        </span>
      </header>

      <div v-if="pending && !data" class="admin-card p-10 text-center">
        <Loader2 class="mx-auto h-7 w-7 animate-spin text-brand" />
        <p class="mt-3 text-[13px] font-semibold text-ink-soft">Memuat dokumentasi kontainer...</p>
      </div>

      <div v-else-if="error || !job" class="admin-card p-8 text-center">
        <AlertTriangle class="mx-auto h-10 w-10 text-amber-500" />
        <h1 class="mt-3 font-display text-[19px] font-extrabold text-ink">Dokumentasi tidak ditemukan</h1>
        <p class="mt-1.5 text-[13px] text-ink-soft">Tautan yang Anda buka tidak valid atau sudah tidak tersedia.</p>
      </div>

      <template v-else>
        <section class="admin-card p-6">
          <div class="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p class="text-[10.5px] font-extrabold uppercase tracking-[0.16em] text-ink-mute">Nomor Kontainer</p>
              <h1 class="mt-1 font-display text-[26px] font-extrabold tracking-[-0.02em] text-ink">
                {{ job.containerNo }}
              </h1>
            </div>
            <span
              class="admin-badge"
              :class="job.status === 'selesai' ? 'bg-[#e8f3e6] text-[#3f6b3a]' : 'bg-brand-soft text-brand-dark'"
            >
              {{ job.status === 'selesai' ? 'Selesai' : 'Dalam Proses' }}
            </span>
          </div>

          <div class="mt-4 grid gap-3 rounded-2xl bg-cream p-4 text-[13px] sm:grid-cols-2 lg:grid-cols-4">
            <div v-if="job.customerName">
              <p class="text-[11px] font-bold text-ink-mute">Pelanggan</p>
              <p class="font-extrabold text-ink">{{ job.customerName }}</p>
            </div>
            <div v-if="job.vehiclePlateNumber">
              <p class="text-[11px] font-bold text-ink-mute">Armada</p>
              <p class="font-extrabold text-ink">{{ job.vehiclePlateNumber }}</p>
            </div>
            <div v-if="job.driverName">
              <p class="text-[11px] font-bold text-ink-mute">Sopir</p>
              <p class="font-extrabold text-ink">{{ job.driverName }}</p>
            </div>
            <div v-if="job.origin || job.destination">
              <p class="text-[11px] font-bold text-ink-mute">Rute</p>
              <p class="inline-flex items-center gap-1 font-bold text-ink">
                <Truck class="h-3.5 w-3.5 text-brand" />
                {{ job.origin || '-' }} → {{ job.destination || '-' }}
              </p>
            </div>
          </div>
          <p v-if="job.notes" class="mt-3 text-[13px] text-ink-soft">{{ job.notes }}</p>
        </section>

        <div v-if="!job.photos.length" class="admin-card px-6 py-12 text-center">
          <Camera class="mx-auto h-9 w-9 text-ink-mute" />
          <p class="mt-3 text-[14px] font-bold text-ink">Belum ada foto yang diunggah</p>
          <p class="mt-1 text-[13px] text-ink-soft">Dokumentasi akan tampil di sini setelah sopir mengirimkan foto.</p>
        </div>

        <div v-else class="grid gap-4 sm:grid-cols-2">
          <article v-for="photo in job.photos" :key="photo.id" class="admin-card overflow-hidden">
            <a :href="photo.photoUrl" target="_blank" rel="noopener noreferrer" class="block">
              <img :src="photo.photoUrl" :alt="PROOF_STAGE_LABELS[photo.stage]" class="h-64 w-full object-cover" loading="lazy" />
            </a>
            <div class="space-y-2 p-4 text-[12.5px]">
              <span class="admin-badge" :class="PROOF_STAGE_BADGE_CLASSES[photo.stage]">
                {{ PROOF_STAGE_LABELS[photo.stage] }}
              </span>
              <p class="flex items-center gap-1.5 font-semibold text-ink">
                <Clock class="h-3.5 w-3.5 text-brand" />
                {{ formatProofTimestamp(photo.capturedAt) }}
              </p>
              <a
                :href="buildGoogleMapsUrl(photo.latitude, photo.longitude)"
                target="_blank"
                rel="noopener noreferrer"
                class="inline-flex items-center gap-1.5 font-bold text-brand hover:underline"
              >
                <MapPin class="h-3.5 w-3.5" />
                <span>{{ photo.latitude.toFixed(6) }}, {{ photo.longitude.toFixed(6) }} (±{{ photo.accuracyMeters }}m)</span>
                <ExternalLink class="h-3 w-3" />
              </a>
              <p v-if="photo.notes" class="rounded-xl bg-cream px-3 py-2 text-[12px] text-ink-soft">
                {{ photo.notes }}
              </p>
            </div>
          </article>
        </div>
      </template>
    </div>
  </div>
</template>
