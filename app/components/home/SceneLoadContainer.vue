<script setup lang="ts">
import { ArrowUpRight } from 'lucide-vue-next'

const { settings, steps: stepList, buildWhatsappLink } = useSettings()

// Konten langkah proses berasal dari TiDB (lihat /api/content).
const steps = computed(() =>
  stepList.value.map((step) => ({
    ...step,
    icon: resolveStepIcon(step.icon),
  })),
)

const sectionRef = ref<HTMLElement | null>(null)
useReveal(sectionRef)

const consultHref = computed(() =>
  buildWhatsappLink(
    `Halo ${settings.value.companyName}, saya ingin konsultasi rute dan jadwal pengiriman.`,
  ),
)
const consultExternal = computed(() => consultHref.value.startsWith('http'))
</script>

<template>
  <section
    id="proses"
    ref="sectionRef"
    class="relative scroll-mt-24 overflow-hidden rounded-t-[40px] bg-ink py-16 text-white sm:rounded-t-[56px] sm:py-24 lg:py-28"
  >
    <!-- Ambient glows -->
    <div
      class="pointer-events-none absolute -left-24 top-10 h-[420px] w-[420px] rounded-full bg-brand/20 blur-[130px]"
      aria-hidden="true"
    />
    <div
      class="pointer-events-none absolute -bottom-32 -right-20 h-[460px] w-[460px] rounded-full bg-brand-light/10 blur-[140px]"
      aria-hidden="true"
    />
    <div
      class="pointer-events-none absolute inset-0 opacity-[0.22] [background-image:radial-gradient(rgba(255,255,255,0.2)_1px,transparent_1px)] [background-size:26px_26px] [mask-image:linear-gradient(to_bottom,black,transparent_65%)]"
      aria-hidden="true"
    />
    <div class="noise-overlay pointer-events-none absolute inset-0 opacity-[0.06] mix-blend-soft-light" aria-hidden="true" />

    <div class="relative z-10 mx-auto w-full max-w-[1340px] px-5 sm:px-8">
      <!-- Header -->
      <div class="grid items-center gap-6 lg:grid-cols-[minmax(0,1.12fr)_minmax(0,0.88fr)] lg:gap-10">
        <div data-reveal>
          <span
            class="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.06] px-3.5 py-1.5 text-[10.5px] font-extrabold uppercase tracking-[0.18em] text-brand"
          >
            <span class="h-1.5 w-1.5 rounded-full bg-brand" />
            Cara Kerja
          </span>
          <h2
            class="mt-5 max-w-[780px] font-display text-[clamp(2.35rem,5vw,4.3rem)] font-extrabold leading-[1.01] tracking-[-0.05em] text-white"
          >
            Dari gudang Anda hingga
            <span class="text-brand">tiba di tujuan.</span>
          </h2>
          <p class="mt-5 max-w-[480px] text-[15px] leading-relaxed text-white/60">
            Empat langkah sederhana yang kami jaga agar setiap pengiriman terasa jelas, terkoordinasi, dan
            tenang dari awal hingga akhir.
          </p>
          <a
            :href="consultHref"
            :target="consultExternal ? '_blank' : undefined"
            :rel="consultExternal ? 'noopener noreferrer' : undefined"
            class="group mt-6 inline-flex items-center gap-2 text-[13px] font-extrabold text-white transition-colors hover:text-brand"
          >
            <span>Mulai konsultasi</span>
            <span
              class="flex h-8 w-8 items-center justify-center rounded-full bg-brand text-white transition-all duration-300 group-hover:translate-x-0.5 group-hover:bg-white group-hover:text-ink"
            >
              <ArrowUpRight class="h-4 w-4" :stroke-width="2.4" />
            </span>
          </a>
        </div>

        <!-- Armada visual -->
        <div
          data-reveal
          class="relative mx-auto mt-1 w-full max-w-[300px] sm:max-w-[420px] lg:mt-0 lg:justify-self-end xl:max-w-[520px]"
        >
          <div
            class="pointer-events-none absolute left-1/2 top-1/2 -z-10 h-[72%] w-[72%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgba(255,107,26,0.34)_0%,rgba(255,107,26,0.12)_48%,rgba(255,107,26,0)_74%)] blur-[52px]"
            aria-hidden="true"
          />
          <img
            src="/images/fleet-trucks.png"
            alt="Ilustrasi 3D dua truk pengiriman Trijaya Mandiri Khatulistiwa dengan muatan paket tertata"
            width="686"
            height="462"
            loading="lazy"
            decoding="async"
            class="animate-float-soft relative block w-full select-none drop-shadow-[0_34px_46px_rgba(0,0,0,0.5)]"
          />
        </div>
      </div>

      <!-- Steps -->
      <div class="relative mt-10 grid gap-4 sm:mt-12 md:grid-cols-2 xl:grid-cols-4">
        <article
          v-for="step in steps"
          :key="step.id"
          data-reveal
          class="group relative flex min-h-0 flex-col overflow-hidden rounded-[28px] border p-6 transition-all duration-300 hover:-translate-y-1.5 sm:p-7 md:min-h-[255px] xl:min-h-[285px]"
          :class="
            step.featured
              ? 'border-brand bg-brand text-ink shadow-[0_32px_70px_-34px_rgba(255,107,26,0.75)]'
              : 'border-white/10 bg-white/[0.045] hover:border-white/20 hover:bg-white/[0.075]'
          "
        >
          <span
            class="pointer-events-none absolute -bottom-5 right-4 select-none font-display text-[104px] font-extrabold leading-none tracking-[-0.06em] transition-colors duration-300"
            :class="step.featured ? 'text-ink/[0.08]' : 'text-white/[0.04] group-hover:text-white/[0.07]'"
            aria-hidden="true"
          >
            {{ step.number }}
          </span>

          <div class="relative flex items-center justify-between">
            <span
              class="text-[10.5px] font-extrabold uppercase tracking-[0.2em]"
              :class="step.featured ? 'text-ink/70' : 'text-brand'"
            >
              Langkah {{ step.number }}
            </span>
            <span
              class="flex h-11 w-11 items-center justify-center rounded-2xl transition-colors duration-300"
              :class="
                step.featured
                  ? 'bg-ink text-white'
                  : 'bg-white/[0.08] text-brand group-hover:bg-brand group-hover:text-white'
              "
            >
              <component :is="step.icon" class="h-5 w-5" :stroke-width="2" />
            </span>
          </div>

          <div class="relative mt-auto pt-8 md:pt-12">
            <h3
              class="font-display text-[22px] font-extrabold leading-[1.15] tracking-[-0.035em]"
              :class="step.featured ? 'text-ink' : 'text-white'"
            >
              {{ step.title }}
            </h3>
            <p
              class="mt-3 max-w-[270px] text-[13.5px] leading-relaxed"
              :class="step.featured ? 'text-ink/80' : 'text-white/60'"
            >
              {{ step.description }}
            </p>
          </div>
        </article>
      </div>

      <!-- Footnote -->
      <div
        data-reveal
        class="mt-8 flex flex-col gap-3 border-t border-white/10 pt-6 text-xs text-white/45 sm:mt-10 sm:flex-row sm:items-center sm:justify-between"
      >
        <p>Rute, jadwal, dan jenis layanan disesuaikan dengan kesepakatan serta kebutuhan muatan Anda.</p>
        <span class="font-semibold text-white/70">PT Trijaya Mandiri Khatulistiwa &bull; Kalimantan Barat</span>
      </div>
    </div>
  </section>
</template>
