<script setup lang="ts">
import { ArrowUp, ArrowUpRight, MapPin, MessageCircle } from 'lucide-vue-next'

const { settings, services, buildWhatsappLink } = useSettings()

const navLinks = [
  { label: 'Beranda', href: '#beranda' },
  { label: 'Layanan', href: '#layanan' },
  { label: 'Proses', href: '#proses' },
  { label: 'Keunggulan', href: '#keunggulan' },
  { label: 'Tim Kami', href: '/tim' },
  { label: 'Kontak', href: '#kontak' },
]

const serviceLinks = computed(() => services.value.map((service) => service.title))

const displayValue = (value: string | undefined, fallback: string) => {
  if (!value || value.includes('[')) return fallback
  return value
}

const contactItems = computed(() => [
  {
    label: 'WhatsApp',
    value: displayValue(settings.value.whatsappNumber, 'Terhubung lewat tombol WhatsApp'),
  },
  {
    label: 'Email',
    value: displayValue(settings.value.email, 'Tersedia atas permintaan'),
  },
  {
    label: 'Alamat',
    value: displayValue(settings.value.address, 'Kalimantan Barat, Indonesia'),
  },
  {
    label: 'Jam Kerja',
    value: displayValue(settings.value.workingHours, 'Sesuai kesepakatan pengiriman'),
  },
])

const waHref = computed(() => buildWhatsappLink())
const waExternal = computed(() => waHref.value.startsWith('http'))
</script>

<template>
  <footer class="relative overflow-hidden rounded-t-[40px] bg-ink text-white sm:rounded-t-[56px]">
    <!-- Ambient accents -->
    <div
      class="pointer-events-none absolute -left-24 top-0 h-80 w-80 rounded-full glow-fade text-brand/15"
      aria-hidden="true"
    />
    <div
      class="pointer-events-none absolute -right-20 bottom-0 h-96 w-96 rounded-full glow-fade text-brand/10"
      aria-hidden="true"
    />
    <div class="noise-overlay pointer-events-none max-lg:hidden absolute inset-0 opacity-[0.05]" aria-hidden="true" />

    <!-- Giant watermark -->
    <div
      class="pointer-events-none absolute inset-x-0 bottom-0 select-none overflow-hidden text-center"
      aria-hidden="true"
    >
      <p class="translate-y-[24%] whitespace-nowrap font-display text-[19vw] font-extrabold leading-none tracking-[-0.07em] text-white/[0.035]">
        trijaya.
      </p>
    </div>

    <div class="relative z-10 mx-auto w-full max-w-[1340px] px-5 pb-8 pt-14 sm:px-8 sm:pt-20">
      <div class="grid gap-9 sm:gap-12 lg:grid-cols-[1.3fr_0.65fr_0.85fr_1.1fr] lg:gap-10">
        <!-- Brand -->
        <div>
          <a
            href="#beranda"
            class="inline-flex items-baseline gap-0.5 font-display text-[32px] font-extrabold leading-none tracking-[-0.055em] text-white"
          >
            <span>trijaya</span>
            <span class="text-brand">.</span>
          </a>
          <p class="mt-4 max-w-[300px] text-sm leading-relaxed text-white/60">
            {{ settings.tagline }} Aman, terukur, dan mudah dihubungi dari gudang Anda hingga tujuan.
          </p>
          <span
            class="mt-6 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.06] px-4 py-2 text-xs font-semibold text-white/80"
          >
            <MapPin class="h-3.5 w-3.5 text-brand" />
            Fokus layanan Kalimantan Barat
          </span>
        </div>

        <!-- Navigasi -->
        <div>
          <h3 class="text-[11px] font-bold uppercase tracking-[0.2em] text-white/40">Jelajahi</h3>
          <ul class="mt-5 space-y-3 text-sm">
            <li v-for="link in navLinks" :key="link.href">
              <a
                :href="link.href"
                class="inline-flex items-center gap-2 text-white/70 transition-colors hover:text-brand"
              >
                {{ link.label }}
              </a>
            </li>
          </ul>
        </div>

        <!-- Layanan -->
        <div>
          <h3 class="text-[11px] font-bold uppercase tracking-[0.2em] text-white/40">Layanan</h3>
          <ul class="mt-5 space-y-3 text-sm">
            <li v-for="service in serviceLinks" :key="service">
              <a
                href="#layanan"
                class="inline-flex items-center gap-2 text-white/70 transition-colors hover:text-brand"
              >
                {{ service }}
              </a>
            </li>
          </ul>
        </div>

        <!-- Kontak -->
        <div>
          <h3 class="text-[11px] font-bold uppercase tracking-[0.2em] text-white/40">Kontak</h3>
          <ul class="mt-5 space-y-4 text-sm">
            <li v-for="item in contactItems" :key="item.label">
              <p class="text-[11px] font-semibold uppercase tracking-wider text-white/35">{{ item.label }}</p>
              <p class="mt-0.5 break-words text-white/80">{{ item.value }}</p>
            </li>
          </ul>
          <a
            :href="waHref"
            :target="waExternal ? '_blank' : undefined"
            :rel="waExternal ? 'noopener noreferrer' : undefined"
            class="group mt-6 inline-flex h-12 items-center gap-2.5 rounded-full bg-brand pl-5 pr-4 text-[13px] font-bold text-white transition-all duration-300 hover:-translate-y-0.5 hover:bg-white hover:text-ink"
          >
            <MessageCircle class="h-4 w-4" :stroke-width="2.3" />
            <span>Minta Penawaran</span>
            <ArrowUpRight class="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" :stroke-width="2.4" />
          </a>
        </div>
      </div>

      <div
        class="mt-14 flex flex-col gap-4 border-t border-white/10 pt-6 text-xs text-white/45 sm:flex-row sm:items-center sm:justify-between"
      >
        <p>&copy; {{ new Date().getFullYear() }} {{ settings.companyName }}. Seluruh hak cipta dilindungi.</p>
        <div class="flex flex-wrap items-center gap-x-6 gap-y-2">
          <span>Herman Firmansyah — IT Specialist</span>
          <span>Kalimantan Barat, Indonesia</span>
          <a
            href="#beranda"
            class="inline-flex items-center gap-1.5 font-semibold text-white/70 transition-colors hover:text-brand"
          >
            <span>Kembali ke atas</span>
            <ArrowUp class="h-3.5 w-3.5" />
          </a>
        </div>
      </div>
    </div>
  </footer>
</template>
