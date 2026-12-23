<script setup lang="ts">
import gsap from 'gsap'
import { ArrowRight, MapPin, Package } from 'lucide-vue-next'

const { settings, buildWhatsappLink } = useSettings()

const heroRef = ref<HTMLElement | null>(null)
const formRef = ref<HTMLFormElement | null>(null)
const visualRef = ref<HTMLElement | null>(null)

const origin = useState('quote-origin', () => '')
const destination = useState('quote-destination', () => '')

const stats = [
  { value: 'Kalbar', label: 'Fokus jangkauan layanan' },
  { value: 'Darat & Laut', label: 'Solusi pengiriman' },
  { value: 'Langsung', label: 'Komunikasi dengan tim' },
]

const handleQuote = () => {
  const from = origin.value.trim()
  const to = destination.value.trim()

  let message = `Halo ${settings.value.companyName}, saya ingin meminta penawaran pengiriman.`
  if (from && to) {
    message = `Halo ${settings.value.companyName}, saya ingin meminta penawaran pengiriman dari ${from} ke ${to}.`
  } else if (from) {
    message = `Halo ${settings.value.companyName}, saya ingin mengirim barang dari ${from}. Mohon informasi rute dan penawarannya.`
  } else if (to) {
    message = `Halo ${settings.value.companyName}, saya ingin mengirim barang ke ${to}. Mohon informasi rute dan penawarannya.`
  }

  const link = buildWhatsappLink(message)
  if (link.startsWith('http')) {
    window.open(link, '_blank', 'noopener,noreferrer')
    return
  }

  document.getElementById('kontak')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

let ctx: gsap.Context | null = null

onMounted(() => {
  if (!heroRef.value) return
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

  ctx = gsap.context(() => {
    const tl = gsap.timeline({ defaults: { ease: 'power3.out' } })

    tl.from('.hero-title-line', { yPercent: 112, opacity: 0, duration: 0.7, stagger: 0.07 })
      .from('.hero-copy', { y: 16, opacity: 0, duration: 0.45 }, '-=0.4')
      .from(formRef.value, { y: 18, opacity: 0, duration: 0.5 }, '-=0.3')
      .from('.hero-stat', { y: 14, opacity: 0, duration: 0.4, stagger: 0.05 }, '-=0.32')
      .from(visualRef.value, { x: 40, opacity: 0, duration: 0.9, ease: 'power3.out' }, 0.08)
  }, heroRef.value)
})

onUnmounted(() => {
  ctx?.revert()
})
</script>

<template>
  <section
    id="beranda"
    ref="heroRef"
    class="relative isolate overflow-hidden bg-cream pb-8 pt-[88px] sm:pb-10 sm:pt-[104px] lg:pt-[104px]"
  >
    <!-- Warm ambient backdrop -->
    <div
      class="pointer-events-none absolute inset-0 -z-20 bg-[radial-gradient(115%_95%_at_82%_42%,#ffe2ca_0%,rgba(255,239,226,0.72)_28%,rgba(244,240,233,0)_60%)]"
      aria-hidden="true"
    />
    <div
      class="pointer-events-none absolute -left-48 top-1/4 -z-20 h-[560px] w-[560px] rounded-full bg-white/70 blur-[130px]"
      aria-hidden="true"
    />
    <div
      class="pointer-events-none absolute -right-28 top-24 -z-20 h-[440px] w-[440px] rounded-full bg-brand/[0.08] blur-[100px]"
      aria-hidden="true"
    />
    <div
      class="dotted-grid pointer-events-none absolute inset-0 -z-10 opacity-40 [mask-image:linear-gradient(to_bottom,transparent_2%,black_22%,black_70%,transparent_96%)]"
      aria-hidden="true"
    />
    <div class="noise-overlay pointer-events-none absolute inset-0 -z-10 opacity-[0.035] mix-blend-multiply" aria-hidden="true" />

    <div class="relative z-10 mx-auto w-full max-w-[1340px] px-5 sm:px-8">
      <div
        class="grid items-center gap-4 lg:grid-cols-[minmax(0,0.93fr)_minmax(0,1.07fr)] lg:gap-2 xl:grid-cols-[minmax(0,0.87fr)_minmax(0,1.13fr)] xl:gap-4"
      >
        <!-- ============ LEFT: COPY & QUOTE FORM ============ -->
        <div class="relative z-20 max-w-[610px]">
          <h1
            class="font-display text-[clamp(2.85rem,12vw,4rem)] font-extrabold leading-[0.93] tracking-[-0.058em] text-ink sm:text-[clamp(3.9rem,8vw,4.7rem)] lg:text-[clamp(3.35rem,5.45vw,5.2rem)]"
          >
            <span class="-mb-[0.08em] block overflow-hidden pb-[0.08em]">
              <span class="hero-title-line block">Kirim</span>
            </span>
            <span class="-mb-[0.08em] block overflow-hidden pb-[0.08em]">
              <span class="hero-title-line block">Apa Saja.</span>
            </span>
            <span class="-mb-[0.08em] block overflow-hidden pb-[0.08em]">
              <span class="hero-title-line block text-brand">Ke Mana Saja.</span>
            </span>
          </h1>
          
          <p class="hero-copy mt-5 max-w-[478px] text-[14.5px] leading-[1.7] text-ink-soft sm:mt-6 sm:text-[15.5px]">
            <span class="font-bold text-ink">{{ settings.companyName }}</span> melayani pengiriman barang di
            Kalimantan Barat — aman, terukur, dan mudah dihubungi. Dari gudang Anda hingga tujuan.
          </p>

          <!-- Pill quote form -->
          <form ref="formRef" class="mt-7 w-full max-w-[575px] sm:mt-8" @submit.prevent="handleQuote">
            <div
              class="flex flex-col gap-1 rounded-[28px] border border-black/[0.05] bg-white p-2 shadow-[0_26px_55px_-26px_rgba(73,42,10,0.4)] sm:flex-row sm:items-center sm:gap-0 sm:rounded-full sm:pl-5 sm:pr-2 lg:flex-col lg:items-stretch lg:gap-1 lg:rounded-[28px] lg:p-2 xl:flex-row xl:items-center xl:gap-0 xl:rounded-full xl:pl-3.5 xl:pr-1"
            >
              <!-- Origin -->
              <div
                class="flex min-w-0 flex-1 items-center gap-3 px-2 py-1.5 sm:px-0 sm:py-0 lg:px-2 lg:py-1.5 xl:gap-2.5 xl:px-0 xl:py-0"
              >
                <span
                  class="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-brand-soft text-brand xl:h-9 xl:w-9"
                >
                  <Package class="h-[19px] w-[19px]" :stroke-width="2.2" />
                </span>
                <div class="min-w-0 flex-1">
                  <label
                    for="hero-origin"
                    class="block text-[9.5px] font-extrabold uppercase tracking-[0.16em] text-ink-mute"
                  >
                    Lokasi asal
                  </label>
                  <input
                    id="hero-origin"
                    v-model="origin"
                    type="text"
                    name="origin"
                    autocomplete="off"
                    placeholder="Dari mana barang dikirim?"
                    class="mt-0.5 w-full bg-transparent text-[13.5px] font-semibold text-ink outline-none placeholder:font-medium placeholder:text-ink-mute/80"
                  />
                </div>
              </div>

              <span
                class="mx-4 hidden h-9 w-px shrink-0 bg-black/[0.08] sm:block lg:hidden xl:mx-2.5 xl:block"
                aria-hidden="true"
              />
              <span class="mx-3 h-px bg-black/[0.07] sm:hidden lg:block xl:hidden" aria-hidden="true" />

              <!-- Destination + submit -->
              <div
                class="flex min-w-0 flex-1 items-center gap-3 px-2 py-1.5 sm:px-0 sm:py-0 lg:px-2 lg:py-1.5 xl:gap-2 xl:px-0 xl:py-0"
              >
                <span
                  class="hidden h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#f5f1eb] text-ink/50 sm:flex xl:h-9 xl:w-9"
                  aria-hidden="true"
                >
                  <MapPin class="h-[19px] w-[19px]" :stroke-width="2.2" />
                </span>
                <div class="min-w-0 flex-1">
                  <label
                    for="hero-destination"
                    class="block text-[9.5px] font-extrabold uppercase tracking-[0.16em] text-ink-mute"
                  >
                    Lokasi tujuan
                  </label>
                  <input
                    id="hero-destination"
                    v-model="destination"
                    type="text"
                    name="destination"
                    autocomplete="off"
                    placeholder="Mau dikirim ke mana?"
                    class="mt-0.5 w-full bg-transparent text-[13.5px] font-semibold text-ink outline-none placeholder:font-medium placeholder:text-ink-mute/80"
                  />
                </div>
                <button
                  type="submit"
                  class="group ml-auto flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-brand text-white shadow-[0_14px_28px_-12px_rgba(255,107,26,0.95)] transition-all duration-300 hover:scale-105 hover:bg-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 sm:h-[50px] sm:w-[50px] xl:h-11 xl:w-11"
                  aria-label="Minta penawaran pengiriman"
                >
                  <ArrowRight
                    class="h-5 w-5 transition-transform duration-300 group-hover:translate-x-0.5"
                    :stroke-width="2.4"
                  />
                </button>
              </div>
            </div>
          </form>

          <!-- Trust markers -->
          <div class="mt-8 flex max-w-[540px] items-stretch sm:mt-9 lg:mt-8 xl:mt-9">
            <div
              v-for="(stat, index) in stats"
              :key="stat.value"
              class="hero-stat min-w-0 flex-1"
              :class="index > 0 ? 'border-l border-black/10 pl-4 sm:pl-7 xl:pl-5' : 'pr-3 sm:pr-6'"
            >
              <p
                class="whitespace-nowrap font-display text-[18px] font-extrabold leading-none tracking-[-0.045em] text-ink sm:text-[24px] lg:text-[19px] xl:text-[23px] 2xl:text-[24px]"
              >
                {{ stat.value }}
              </p>
              <p class="mt-2 max-w-[130px] text-[10.5px] font-medium leading-snug text-ink-soft sm:text-xs">
                {{ stat.label }}
              </p>
            </div>
          </div>
        </div>

        <!-- ============ RIGHT: ISOMETRIC HUB ILLUSTRATION ============ -->
        <div
          ref="visualRef"
          class="relative z-10 mt-2 lg:mt-0 lg:-mr-2 lg:w-[104%] lg:max-w-none lg:justify-self-end xl:-mr-14 xl:w-[104%] 2xl:-mr-16"
        >
          <!-- Warm halo behind the artwork -->
          <div
            class="pointer-events-none absolute left-1/2 top-1/2 -z-20 h-[84%] w-[84%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgba(255,107,26,0.26)_0%,rgba(255,170,110,0.15)_45%,rgba(255,255,255,0)_72%)] blur-[42px]"
            aria-hidden="true"
          />
          <!-- Slowly rotating dashed orbit -->
          <svg
            class="animate-spin-slow pointer-events-none absolute left-1/2 top-1/2 -z-10 hidden h-[520px] w-[520px] -translate-x-1/2 -translate-y-1/2 text-brand/30 lg:block xl:h-[580px] xl:w-[580px]"
            viewBox="0 0 600 600"
            fill="none"
            aria-hidden="true"
          >
            <circle cx="300" cy="300" r="286" stroke="currentColor" stroke-width="1.5" stroke-dasharray="5 13" />
            <circle cx="300" cy="14" r="5.5" fill="#FF6B1A" />
            <circle cx="548" cy="452" r="4" fill="#171511" fill-opacity="0.22" />
          </svg>

          <img
            :src="settings.heroShipUrl || '/images/hero-trijaya-hub.png'"
            alt="Ilustrasi 3D gudang Trijaya Mandiri Khatulistiwa dengan truk pengiriman, paket, dan jalur distribusi"
            width="682"
            height="466"
            fetchpriority="high"
            decoding="async"
            class="animate-float-soft relative mx-auto block w-full max-w-[560px] select-none drop-shadow-[0_32px_40px_rgba(73,42,10,0.18)] sm:max-w-[620px] lg:max-w-none"
          />
        </div>
      </div>
    </div>
  </section>
</template>
