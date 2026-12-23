<script setup lang="ts">
import { ArrowUpRight } from 'lucide-vue-next'
import { KALBAR_MAP } from '~/data/kalbarMap'

const { settings, advantages: advantageList, buildWhatsappLink } = useSettings()

// Aksen peta 3D: siluet Kalimantan Barat ditumpuk vertikal untuk membentuk
// dinding ekstrusi (gelap di bawah, menyala oranye di atas).
const MAP_DEPTH = 16
const MAP_SIDE_TOP = '#ff7a2e'
const MAP_SIDE_BOTTOM = '#5c2308'

const mixHex = (from: string, to: string, t: number) => {
  const a = from.match(/\w\w/g)!.map((h) => parseInt(h, 16))
  const b = to.match(/\w\w/g)!.map((h) => parseInt(h, 16))
  return `#${a
    .map((v, i) => Math.round(v + (b[i] - v) * t).toString(16).padStart(2, '0'))
    .join('')}`
}

const mapSideLayers = Array.from({ length: MAP_DEPTH }, (_, index) => {
  const offset = MAP_DEPTH - index
  return {
    y: offset,
    color: mixHex(MAP_SIDE_BOTTOM, MAP_SIDE_TOP, Math.pow(1 - offset / MAP_DEPTH, 1.6)),
  }
})

const map = KALBAR_MAP

// Konten keunggulan berasal dari TiDB (lihat /api/content).
const advantages = computed(() =>
  advantageList.value.map((item) => ({
    ...item,
    icon: resolveAdvantageIcon(item.icon),
  })),
)

const sectionRef = ref<HTMLElement | null>(null)
useReveal(sectionRef)

const consultHref = computed(() =>
  buildWhatsappLink(
    `Halo ${settings.value.companyName}, saya ingin konsultasi rute pengiriman di Kalimantan Barat.`,
  ),
)
const consultExternal = computed(() => consultHref.value.startsWith('http'))
</script>

<template>
  <section
    id="keunggulan"
    ref="sectionRef"
    class="relative scroll-mt-24 overflow-hidden bg-cream py-16 sm:py-24 lg:py-28"
  >
    <div
      class="pointer-events-none absolute -right-40 top-10 h-[460px] w-[460px] rounded-full bg-brand/[0.07] blur-[120px]"
      aria-hidden="true"
    />
    <div
      class="pointer-events-none absolute -left-32 bottom-0 h-96 w-96 rounded-full bg-white/80 blur-[110px]"
      aria-hidden="true"
    />

    <div class="relative z-10 mx-auto w-full max-w-[1340px] px-5 sm:px-8">
      <!-- Header -->
      <div class="flex flex-col gap-7 lg:flex-row lg:items-end lg:justify-between">
        <div data-reveal class="max-w-[810px]">
          <span
            class="inline-flex items-center gap-2 rounded-full border border-brand/15 bg-brand-soft px-3.5 py-1.5 text-[10.5px] font-extrabold uppercase tracking-[0.18em] text-brand-dark"
          >
            <span class="h-1.5 w-1.5 rounded-full bg-brand" />
            Kenapa Trijaya
          </span>
          <h2
            class="mt-5 font-display text-[clamp(2.3rem,5vw,4.1rem)] font-extrabold leading-[1.02] tracking-[-0.05em] text-ink"
          >
            Ditangani serius, dikomunikasikan dengan
            <span class="text-brand">jelas.</span>
          </h2>
        </div>
        <p data-reveal class="max-w-[360px] text-[15px] leading-relaxed text-ink-soft lg:pb-1.5">
          Empat hal yang kami jaga di setiap pengiriman, agar Anda cukup fokus pada bisnis dan barang Anda
          sampai di tujuan.
        </p>
      </div>

      <!-- Content grid -->
      <div class="mt-10 grid gap-5 sm:mt-12 lg:grid-cols-[1.12fr_0.88fr]">
        <!-- Advantages -->
        <div class="grid gap-4 sm:grid-cols-2 sm:gap-5">
          <article
            v-for="item in advantages"
            :key="item.id"
            data-reveal
            class="group relative flex min-h-0 flex-col overflow-hidden rounded-[28px] border border-black/[0.06] bg-white p-6 shadow-[0_18px_45px_-38px_rgba(60,36,10,0.4)] transition-all duration-300 hover:-translate-y-1.5 hover:border-brand/25 hover:shadow-[0_28px_60px_-34px_rgba(60,36,10,0.38)] sm:min-h-[225px] sm:p-7 lg:min-h-[238px]"
          >
            <div
              class="pointer-events-none absolute -right-10 -top-10 h-28 w-28 rounded-full bg-brand-soft opacity-0 blur-2xl transition-opacity duration-500 group-hover:opacity-100"
              aria-hidden="true"
            />
            <div class="relative flex items-start justify-between">
              <span
                class="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-soft text-brand transition-colors duration-300 group-hover:bg-brand group-hover:text-white"
              >
                <component :is="item.icon" class="h-[22px] w-[22px]" :stroke-width="2" />
              </span>
              <span class="font-display text-[13px] font-extrabold tracking-[0.2em] text-ink/25">
                {{ item.number }}
              </span>
            </div>

            <div class="relative mt-auto pt-6 sm:pt-8">
              <h3 class="font-display text-[21px] font-extrabold leading-tight tracking-[-0.035em] text-ink">
                {{ item.title }}
              </h3>
              <p class="mt-2.5 max-w-[300px] text-[13.5px] leading-relaxed text-ink-soft">
                {{ item.description }}
              </p>
            </div>
          </article>
        </div>

        <!-- Coverage / route card -->
        <aside
          data-reveal
          class="relative flex flex-col overflow-hidden rounded-[32px] bg-ink p-6 text-white shadow-[0_36px_80px_-42px_rgba(23,21,17,0.85)] sm:p-8 lg:min-h-[496px]"
        >
          <div
            class="pointer-events-none absolute -right-24 -top-20 h-72 w-72 rounded-full bg-brand/25 blur-[90px]"
            aria-hidden="true"
          />
          <div class="noise-overlay pointer-events-none absolute inset-0 opacity-[0.06] mix-blend-soft-light" aria-hidden="true" />

          <div class="relative z-10">
            <span
              class="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.06] px-3.5 py-1.5 text-[10.5px] font-extrabold uppercase tracking-[0.18em] text-brand"
            >
              <span class="h-1.5 w-1.5 rounded-full bg-brand" />
              Fokus Kawasan
            </span>
            <h3
              class="mt-5 font-display text-[32px] font-extrabold leading-[1.04] tracking-[-0.045em] sm:text-[38px]"
            >
              Dekat dengan<br />
              <span class="text-brand">Kalimantan Barat.</span>
            </h3>
            <p class="mt-4 max-w-[345px] text-[13.5px] leading-relaxed text-white/60">
              Rute dan jadwal disesuaikan dengan lokasi asal, tujuan, serta kebutuhan muatan Anda.
            </p>
          </div>

          <!-- Route illustration: 3D map accent of Kalimantan Barat -->
          <div class="relative z-10 mt-4 flex-1">
            <svg
              :viewBox="map.viewBox"
              class="kalbar-map h-auto w-full overflow-visible"
              fill="none"
              role="img"
              aria-label="Peta 3D Kalimantan Barat dengan ilustrasi rute dari lokasi asal Anda menuju tujuan"
            >
              <defs>
                <path id="kb-land" :d="map.landPath" />
                <clipPath id="kb-clip">
                  <use href="#kb-land" />
                </clipPath>
                <linearGradient id="kb-top" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0" stop-color="#4a3a2c" />
                  <stop offset="0.45" stop-color="#2c2620" />
                  <stop offset="1" stop-color="#1b1916" />
                </linearGradient>
                <linearGradient id="kb-rim" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0" stop-color="#ffb27d" />
                  <stop offset="0.5" stop-color="#ff7a2e" />
                  <stop offset="1" stop-color="#ff6b1a" />
                </linearGradient>
                <radialGradient id="kb-glow" cx="0.5" cy="0.5" r="0.5">
                  <stop offset="0" stop-color="#ff6b1a" stop-opacity="0.26" />
                  <stop offset="0.55" stop-color="#ff6b1a" stop-opacity="0.08" />
                  <stop offset="1" stop-color="#ff6b1a" stop-opacity="0" />
                </radialGradient>
                <radialGradient id="kb-shadow" cx="0.5" cy="0.5" r="0.5">
                  <stop offset="0" stop-color="#000000" stop-opacity="0.62" />
                  <stop offset="0.6" stop-color="#000000" stop-opacity="0.28" />
                  <stop offset="1" stop-color="#000000" stop-opacity="0" />
                </radialGradient>
                <pattern id="kb-dots" width="9" height="9" patternUnits="userSpaceOnUse">
                  <circle cx="1" cy="1" r="0.7" fill="#ffffff" fill-opacity="0.16" />
                </pattern>
                <filter id="kb-route-glow" x="-30%" y="-30%" width="160%" height="160%">
                  <feGaussianBlur stdDeviation="2.6" />
                </filter>
              </defs>

              <!-- Ambient glow & orbit rings -->
              <ellipse cx="210" cy="128" rx="205" ry="105" fill="url(#kb-glow)" />
              <g stroke="#ffffff" stroke-opacity="0.07" stroke-width="1">
                <ellipse cx="210" cy="140" rx="186" ry="58" stroke-dasharray="3 7" />
                <ellipse cx="210" cy="140" rx="150" ry="44" />
              </g>

              <!-- Ground shadow -->
              <ellipse cx="212" cy="216" rx="142" ry="13" fill="url(#kb-shadow)" />

              <!-- 3D extruded slab -->
              <g class="kalbar-slab">
                <use
                  v-for="layer in mapSideLayers"
                  :key="layer.y"
                  href="#kb-land"
                  :y="layer.y"
                  :fill="layer.color"
                />
                <!-- Top face -->
                <use href="#kb-land" fill="url(#kb-top)" />
                <!-- Map details clipped to land -->
                <g clip-path="url(#kb-clip)">
                  <rect x="20" y="10" width="380" height="220" fill="url(#kb-dots)" />
                  <g stroke="#ffb27d" stroke-opacity="0.26" stroke-width="0.7" stroke-linejoin="round">
                    <path v-for="(d, index) in map.districtPaths" :key="index" :d="d" />
                  </g>
                  <path
                    :d="map.landPath"
                    stroke="#ffffff"
                    stroke-opacity="0.18"
                    stroke-width="1"
                    transform="translate(0 2.5)"
                  />
                </g>
                <use href="#kb-land" stroke="url(#kb-rim)" stroke-width="1.25" stroke-linejoin="round" />
              </g>

              <!-- Secondary city dots -->
              <g fill="#ffffff" fill-opacity="0.55">
                <circle v-for="(city, index) in map.cities" :key="index" :cx="city.x" :cy="city.y" r="1.8" />
              </g>

              <!-- Route -->
              <path
                :d="map.routePath"
                stroke="#ff6b1a"
                stroke-opacity="0.45"
                stroke-width="6"
                stroke-linecap="round"
                filter="url(#kb-route-glow)"
              />
              <path
                class="route-dash"
                :d="map.routePath"
                stroke="#ff8d4c"
                stroke-width="2.4"
                stroke-linecap="round"
                stroke-dasharray="0.5 8"
              />

              <!-- Waypoints -->
              <g v-for="(point, index) in map.waypoints" :key="`wp-${index}`">
                <circle :cx="point.x" :cy="point.y" r="4.4" fill="#1b1916" stroke="#ff8d4c" stroke-width="2.2" />
                <circle :cx="point.x" :cy="point.y" r="1.7" fill="#ffffff" />
              </g>

              <!-- Origin -->
              <g>
                <circle
                  class="kb-ping"
                  :cx="map.origin.x"
                  :cy="map.origin.y"
                  r="15"
                  fill="#ff6b1a"
                  fill-opacity="0.16"
                  stroke="#ff6b1a"
                  stroke-width="1.2"
                />
                <circle
                  :cx="map.origin.x"
                  :cy="map.origin.y"
                  r="16"
                  fill="#ff6b1a"
                  fill-opacity="0.14"
                  stroke="#ff6b1a"
                  stroke-opacity="0.5"
                  stroke-width="1.2"
                />
                <circle :cx="map.origin.x" :cy="map.origin.y" r="7" fill="#ff6b1a" stroke="#1b1916" stroke-width="2" />
                <circle :cx="map.origin.x" :cy="map.origin.y" r="2.6" fill="#ffffff" />
                <rect
                  :x="map.origin.x - 48"
                  :y="map.origin.y + 44"
                  width="96"
                  height="26"
                  rx="13"
                  fill="#1d1a16"
                  fill-opacity="0.94"
                  stroke="#ffffff"
                  stroke-opacity="0.14"
                />
                <text
                  :x="map.origin.x"
                  :y="map.origin.y + 61"
                  text-anchor="middle"
                  fill="#ffffff"
                  fill-opacity="0.9"
                  font-size="9.5"
                  font-weight="800"
                  letter-spacing="1.3"
                >
                  ASAL ANDA
                </text>
              </g>

              <!-- Destination -->
              <g>
                <circle class="kb-ping kb-ping--late" :cx="map.destination.x" :cy="map.destination.y" r="18" fill="#ff6b1a" fill-opacity="0.2" />
                <circle :cx="map.destination.x" :cy="map.destination.y" r="19" fill="#ff6b1a" fill-opacity="0.18" />
                <circle
                  :cx="map.destination.x"
                  :cy="map.destination.y"
                  r="10"
                  fill="#ff6b1a"
                  stroke="#ffffff"
                  stroke-width="2.4"
                />
                <circle :cx="map.destination.x" :cy="map.destination.y" r="3.2" fill="#ffffff" />
                <rect
                  :x="map.destination.x - 42"
                  :y="map.destination.y - 50"
                  width="84"
                  height="26"
                  rx="13"
                  fill="#ff6b1a"
                />
                <text
                  :x="map.destination.x"
                  :y="map.destination.y - 33"
                  text-anchor="middle"
                  fill="#ffffff"
                  font-size="9.5"
                  font-weight="800"
                  letter-spacing="1.3"
                >
                  TUJUAN
                </text>
              </g>

              <!-- Compass -->
              <g opacity="0.62">
                <circle cx="42" cy="44" r="22" stroke="#ffffff" stroke-opacity="0.16" />
                <path d="M 42 27 L 47 44 L 42 61 L 37 44 Z" fill="#ffffff" fill-opacity="0.34" />
                <circle cx="42" cy="44" r="2.8" fill="#FF6B1A" />
              </g>
            </svg>
          </div>

          <div
            class="relative z-10 mt-5 flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-5"
          >
            <div class="flex flex-wrap gap-2">
              <span class="rounded-full bg-white/[0.07] px-3 py-1.5 text-[11px] font-semibold text-white/70">
                Rute fleksibel
              </span>
              <span class="rounded-full bg-white/[0.07] px-3 py-1.5 text-[11px] font-semibold text-white/70">
                Jadwal terkoordinasi
              </span>
            </div>
            <a
              :href="consultHref"
              :target="consultExternal ? '_blank' : undefined"
              :rel="consultExternal ? 'noopener noreferrer' : undefined"
              class="group inline-flex items-center gap-1.5 text-[12.5px] font-extrabold text-white transition-colors hover:text-brand"
            >
              <span>Hubungi kami</span>
              <ArrowUpRight
                class="h-4 w-4 text-brand transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                :stroke-width="2.4"
              />
            </a>
          </div>
        </aside>
      </div>
    </div>
  </section>
</template>

<style scoped>
.route-dash {
  animation: routeDash 4s linear infinite;
}

.kalbar-slab {
  animation: kalbarFloat 7s ease-in-out infinite;
  transform-box: fill-box;
  transform-origin: center;
}

.kb-ping {
  transform-box: fill-box;
  transform-origin: center;
  animation: kbPing 2.8s ease-out infinite;
}

.kb-ping--late {
  animation-delay: 0.6s;
}

@keyframes routeDash {
  to {
    stroke-dashoffset: -68;
  }
}

@keyframes kalbarFloat {
  0%,
  100% {
    transform: translateY(0);
  }
  50% {
    transform: translateY(-4px);
  }
}

@keyframes kbPing {
  0% {
    transform: scale(0.7);
    opacity: 0.85;
  }
  70% {
    transform: scale(1.9);
    opacity: 0;
  }
  100% {
    transform: scale(1.9);
    opacity: 0;
  }
}

@media (prefers-reduced-motion: reduce) {
  .route-dash,
  .kalbar-slab,
  .kb-ping {
    animation: none;
  }

  .kb-ping {
    opacity: 0;
  }
}
</style>
