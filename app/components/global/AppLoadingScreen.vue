<script setup lang="ts">
const { settings } = useSettings()
const appReady = useState('app-ready', () => false)

// Durasi tampil minimal agar animasi truk sempat terlihat, lalu menunggu
// seluruh aset halaman selesai dimuat sebelum layar ditutup.
const MIN_SHOW_MS = 1100
const MAX_WAIT_MS = 3500
const FADE_MS = 650

const isVisible = ref(true)
const isLeaving = ref(false)
const progress = ref(0)
const videoRef = ref<HTMLVideoElement | null>(null)
// True bila autoplay ditolak browser (webview HP, iPhone Low Power
// Mode, dsb.): loading screen beralih ke WebP animasi agar tetap hidup.
const videoBlocked = ref(false)

let startedAt = 0
let rafId = 0
let fadeTimer: ReturnType<typeof setTimeout> | null = null
let maxTimer: ReturnType<typeof setTimeout> | null = null
let pageLoaded = false
let reducedMotion = false
let finished = false
let videoEnabled = false
let videoPlaying = false
let videoPlayingAt = 0
let videoBlockedAt = 0
let gestureRetryHandler: (() => void) | null = null

const setScrollLocked = (locked: boolean) => {
  document.documentElement.style.overflow = locked ? 'hidden' : ''
  document.body.style.overflow = locked ? 'hidden' : ''
}

const finish = () => {
  if (finished) return
  finished = true
  progress.value = 100
  isLeaving.value = true
  setScrollLocked(false)
  appReady.value = true
  fadeTimer = setTimeout(
    () => {
      isVisible.value = false
    },
    reducedMotion ? 0 : FADE_MS,
  )
}

const handleWindowLoad = () => {
  pageLoaded = true
}

const handleReducedMotionLoad = () => {
  pageLoaded = true
  fadeTimer = setTimeout(finish, 250)
}

const tick = (now: number) => {
  const timeRatio = Math.min(1, (now - startedAt) / MIN_SHOW_MS)
  const eased = 1 - Math.pow(1 - timeRatio, 2.4)
  const nextProgress = Math.max(progress.value, Math.min(90, 6 + 84 * eased))
  if (Math.round(nextProgress) !== Math.round(progress.value)) {
    progress.value = nextProgress
  }

  // Tunggu video benar-benar bermain (bukan hanya poster) sebelum
  // loading screen ditutup, agar animasi truk sempat terlihat di HP.
  // Bila video terblokir dan WebP animasi yang tampil, tunggu sebentar
  // agar animasinya juga sempat terlihat.
  const videoDone =
    !videoEnabled ||
    (videoPlaying && now - videoPlayingAt >= 900) ||
    (videoBlocked.value && videoBlockedAt > 0 && now - videoBlockedAt >= 1500)
  if (pageLoaded && timeRatio >= 1 && videoDone) {
    finish()
    return
  }

  rafId = requestAnimationFrame(tick)
}

onMounted(() => {
  reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  startedAt = performance.now()
  setScrollLocked(true)

  // Video loading selalu diusahakan diputar otomatis di HP maupun
  // desktop (muted + playsinline), kecuali reduced-motion. Ukuran video
  // hanya ±255KB, jadi pemblokiran hemat-data tidak lagi dipakai: di
  // banyak HP fitur itu aktif dan justru membuat video diam.
  if (!reducedMotion && videoRef.value) {
    videoEnabled = true
    const video = videoRef.value

    const tryPlay = () => {
      if (finished || !video.paused) return
      video.muted = true
      video.setAttribute('muted', '')
      video.setAttribute('playsinline', '')
      video.play().catch(() => {
        // Gagal lagi: tampilkan WebP animasi (tidak tunduk pada
        // kebijakan autoplay video — tetap bergerak di iPhone Low
        // Power Mode sekalipun), lalu coba lagi saat sentuhan/klik
        // pertama pengguna (browser HP/webview yang menuntut gestur
        // biasanya mengizinkan play() setelah itu).
        videoBlocked.value = true
        if (!videoBlockedAt) videoBlockedAt = performance.now()
        if (gestureRetryHandler) {
          window.addEventListener('pointerdown', gestureRetryHandler, { once: true })
          window.addEventListener('touchstart', gestureRetryHandler, { once: true, passive: true })
        }
      })
    }
    gestureRetryHandler = tryPlay

    video.addEventListener('playing', () => {
      videoPlaying = true
      videoPlayingAt = performance.now()
      videoBlocked.value = false
    }, { once: true })
    // Percobaan pertama bisa terjadi sebelum data siap; ulangi di canplay.
    video.addEventListener('canplay', () => {
      if (video.paused) tryPlay()
    }, { once: true })

    // Atribut `muted` di template tidak selalu menjadi properti `muted`
    // di elemen (bug lama Vue/Safari) sehingga autoplay ditolak. Setel
    // propertinya langsung sebelum memanggil play().
    tryPlay()
  } else if (videoRef.value) {
    // Atribut autoplay di template dimatikan lagi untuk kasus ini.
    videoRef.value.removeAttribute('autoplay')
    videoRef.value.pause()
  }

  if (document.readyState === 'complete') {
    pageLoaded = true
  } else {
    window.addEventListener('load', reducedMotion ? handleReducedMotionLoad : handleWindowLoad, { once: true })
  }

  if (reducedMotion) {
    progress.value = 100
    if (pageLoaded) {
      fadeTimer = setTimeout(finish, 250)
    }
  } else {
    rafId = requestAnimationFrame(tick)
  }

  // Jangan menahan halaman bila ada aset yang macet, termasuk bila
  // video tidak kunjung bermain di jaringan lambat.
  maxTimer = setTimeout(() => {
    finish()
  }, MAX_WAIT_MS)
})

onBeforeUnmount(() => {
  cancelAnimationFrame(rafId)
  if (fadeTimer) clearTimeout(fadeTimer)
  if (maxTimer) clearTimeout(maxTimer)
  window.removeEventListener('load', handleWindowLoad)
  window.removeEventListener('load', handleReducedMotionLoad)
  if (gestureRetryHandler) {
    window.removeEventListener('pointerdown', gestureRetryHandler)
    window.removeEventListener('touchstart', gestureRetryHandler)
  }
  if (!finished) setScrollLocked(false)
})
</script>

<template>
  <div
    v-if="isVisible"
    id="app-loading-screen"
    class="loading-screen fixed inset-0 z-[120] overflow-hidden bg-cream text-ink"
    :class="{ 'loading-screen--leaving': isLeaving }"
    role="status"
    aria-live="polite"
    :aria-label="`Memuat halaman ${settings.companyName}`"
  >
    <!-- Backdrop: senada dengan hero -->
    <div
      class="pointer-events-none absolute inset-0 bg-[radial-gradient(115%_95%_at_82%_36%,#d3edda_0%,rgba(226,243,232,0.72)_28%,rgba(241,245,240,0)_62%)]"
      aria-hidden="true"
    />
    <div
      class="dotted-grid pointer-events-none absolute inset-0 opacity-40 [mask-image:radial-gradient(78%_68%_at_50%_44%,black_18%,transparent_100%)]"
      aria-hidden="true"
    />
    <div class="noise-overlay pointer-events-none max-lg:hidden absolute inset-0 opacity-[0.035]" aria-hidden="true" />

    <div class="relative flex h-full flex-col">
      <!-- Top bar -->
      <header class="flex items-center justify-between px-6 pt-6 sm:px-10 sm:pt-8">
        <span
          class="flex items-baseline gap-0.5 text-[25px] font-extrabold leading-none tracking-[-0.055em] text-ink sm:text-[28px]"
        >
          trijaya<span class="text-brand">.</span>
        </span>
        <span
          class="inline-flex items-center gap-2 rounded-full border border-black/[0.06] bg-white/70 px-3.5 py-1.5 text-[10px] font-extrabold uppercase tracking-[0.18em] text-ink-soft sm:px-4 sm:text-[10.5px]"
        >
          <span class="relative flex h-1.5 w-1.5">
            <span class="absolute inline-flex h-full w-full animate-ping rounded-full bg-brand opacity-70" />
            <span class="relative inline-flex h-1.5 w-1.5 rounded-full bg-brand" />
          </span>
          Memuat halaman
        </span>
      </header>

      <!-- Stage -->
      <div class="flex min-h-0 flex-1 flex-col items-center justify-center px-6 py-4 text-center">
        <div class="relative w-full max-w-[min(34rem,66vh)]">
          <video
            ref="videoRef"
            class="loading-truck h-auto w-full select-none mix-blend-multiply"
            :class="{ invisible: videoBlocked }"
            src="/aset-loading.mp4"
            poster="/images/loading-truck-poster.png"
            muted
            autoplay
            loop
            playsinline
            preload="auto"
            disablepictureinpicture
            aria-hidden="true"
            tabindex="-1"
          />
          <!-- Pengganti saat autoplay video diblokir browser (mis. iPhone
               Low Power Mode): animasi WebP tetap berjalan karena bukan
               elemen video. Dimuat hanya saat dibutuhkan. -->
          <img
            v-if="videoBlocked"
            src="/images/loading-truck-anim.webp"
            alt=""
            aria-hidden="true"
            class="mix-blend-multiply absolute inset-0 h-full w-full select-none object-contain"
          />
        </div>

        <p
          class="mt-1 inline-flex items-center gap-2 text-[10.5px] font-extrabold uppercase tracking-[0.22em] text-brand sm:mt-2"
        >
          <span class="h-1 w-1 rounded-full bg-brand" />
          Sebentar lagi
        </p>
        <p
          class="mt-3 max-w-[680px] font-display text-[clamp(1.85rem,5.4vw,3.2rem)] font-extrabold leading-[1.02] tracking-[-0.05em] text-ink"
        >
          Menyiapkan perjalanan <span class="text-brand">Anda.</span>
        </p>
        <p class="mt-3 max-w-[400px] text-[13px] leading-relaxed text-ink-soft sm:text-[14px]">
          Rute, jadwal, dan armada sedang kami siapkan agar pengalaman Anda lancar sejak awal.
        </p>

        <div class="mt-6 w-full max-w-[300px] sm:mt-7">
          <div
            class="h-1.5 overflow-hidden rounded-full bg-ink/[0.08]"
            role="progressbar"
            aria-valuemin="0"
            aria-valuemax="100"
            :aria-valuenow="Math.round(progress)"
            aria-label="Progres memuat halaman"
          >
            <div
              class="loading-bar h-full rounded-full bg-gradient-to-r from-brand to-brand-light"
              :style="{ width: `${progress}%` }"
            />
          </div>
          <div class="mt-2.5 flex items-center justify-between text-[11px] font-bold tracking-[0.01em] text-ink-mute">
            <span>Menyiapkan halaman</span>
            <span class="tabular-nums text-ink-soft">{{ Math.round(progress) }}%</span>
          </div>
        </div>
      </div>

      <!-- Bottom bar -->
      <footer
        class="flex items-center justify-between gap-4 px-6 pb-5 text-[11px] font-semibold text-ink-mute sm:px-10 sm:pb-7 sm:text-[11.5px]"
      >
        <span>Kirim Apa Saja, Ke Mana Saja.</span>
        <span class="hidden sm:inline">Kalimantan Barat, Indonesia</span>
      </footer>
    </div>
  </div>
</template>

<style scoped>
.loading-screen {
  transition:
    opacity 650ms cubic-bezier(0.4, 0, 0.2, 1),
    visibility 650ms;
  /* Fallback tanpa JavaScript: layar tetap tertutup otomatis. */
  animation: loadingFallbackHide 500ms ease 8s forwards;
}

.loading-screen--leaving {
  opacity: 0;
  visibility: hidden;
  pointer-events: none;
}

.loading-bar {
  transition: width 120ms linear;
}

@keyframes loadingFallbackHide {
  to {
    opacity: 0;
    visibility: hidden;
    pointer-events: none;
  }
}

@media (prefers-reduced-motion: reduce) {
  .loading-screen {
    transition: none;
  }

  .loading-bar {
    transition: none;
  }
}
</style>
