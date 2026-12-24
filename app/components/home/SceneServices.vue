<script setup lang="ts">
import { ArrowUpRight } from 'lucide-vue-next'

const { services: serviceList, buildWhatsappLink } = useSettings()

// Konten layanan berasal dari TiDB (lihat /api/content), lengkap dengan nama ikon.
const services = computed(() =>
  serviceList.value.map((service) => ({
    ...service,
    icon: resolveServiceIcon(service.icon),
  })),
)

const sectionRef = ref<HTMLElement | null>(null)
useReveal(sectionRef)
</script>

<template>
  <section
    id="layanan"
    ref="sectionRef"
    class="relative scroll-mt-24 overflow-hidden bg-cream py-16 sm:py-24 lg:py-28"
  >
    <!-- Soft warm glow -->
    <div
      class="pointer-events-none absolute -left-32 top-24 h-96 w-96 rounded-full glow-fade text-white/70"
      aria-hidden="true"
    />
    <div
      class="pointer-events-none absolute -right-24 bottom-10 h-96 w-96 rounded-full glow-fade text-brand/[0.07]"
      aria-hidden="true"
    />

    <div class="relative z-10 mx-auto w-full max-w-[1340px] px-5 sm:px-8">
      <!-- Header -->
      <div class="flex flex-col gap-7 lg:flex-row lg:items-end lg:justify-between">
        <div data-reveal class="max-w-[780px]">
          <span
            class="inline-flex items-center gap-2 rounded-full border border-brand/15 bg-brand-soft px-3.5 py-1.5 text-[10.5px] font-extrabold uppercase tracking-[0.18em] text-brand-dark"
          >
            <span class="h-1.5 w-1.5 rounded-full bg-brand" />
            Layanan Kami
          </span>
          <h2
            class="mt-5 font-display text-[clamp(2.3rem,5vw,4.1rem)] font-extrabold leading-[1.02] tracking-[-0.05em] text-ink"
          >
            Satu mitra, banyak cara untuk
            <span class="text-brand">mengirim.</span>
          </h2>
        </div>

        <div data-reveal class="flex max-w-[390px] flex-col items-start gap-5 lg:pb-1">
          <p class="text-[15px] leading-relaxed text-ink-soft">
            Dari distribusi rutin hingga koordinasi muatan lintas jalur, kami bantu sesuaikan layanan dengan
            kebutuhan pengiriman Anda.
          </p>
          <a
            href="#kontak"
            class="group inline-flex items-center gap-2 text-[13px] font-extrabold text-ink transition-colors hover:text-brand"
          >
            <span>Konsultasikan kebutuhan Anda</span>
            <span
              class="flex h-8 w-8 items-center justify-center rounded-full bg-ink text-white transition-all duration-300 group-hover:bg-brand group-hover:text-white"
            >
              <ArrowUpRight class="h-4 w-4" :stroke-width="2.4" />
            </span>
          </a>
        </div>
      </div>

      <!-- Service cards -->
      <div class="mt-10 grid gap-4 sm:mt-12 sm:grid-cols-2 sm:gap-5 xl:grid-cols-4">
        <article
          v-for="service in services"
          :key="service.id"
          data-reveal
          class="group relative flex min-h-0 flex-col overflow-hidden rounded-[30px] p-6 transition-all duration-300 hover:-translate-y-1.5 sm:min-h-[340px] sm:p-7 xl:min-h-[350px]"
          :class="
            service.featured
              ? 'bg-brand text-white shadow-[0_30px_65px_-32px_rgba(230,83,6,0.85)]'
              : 'border border-black/[0.06] bg-white text-ink shadow-[0_18px_45px_-35px_rgba(60,36,10,0.35)] hover:border-brand/25 hover:shadow-[0_28px_60px_-32px_rgba(60,36,10,0.38)]'
          "
        >
          <!-- Decorative ring on featured card -->
          <svg
            v-if="service.featured"
            class="pointer-events-none absolute -right-14 -top-14 h-52 w-52 text-white/25"
            viewBox="0 0 200 200"
            fill="none"
            aria-hidden="true"
          >
            <circle cx="100" cy="100" r="82" stroke="currentColor" stroke-width="1.5" stroke-dasharray="5 8" />
            <circle cx="100" cy="100" r="56" stroke="currentColor" stroke-width="1.5" />
            <circle cx="100" cy="18" r="5" fill="currentColor" />
          </svg>
          <div
            v-else
            class="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full glow-fade text-brand-soft opacity-0 transition-opacity duration-500 group-hover:opacity-100"
            aria-hidden="true"
          />

          <div class="relative flex items-start justify-between">
            <span
              class="flex h-12 w-12 items-center justify-center rounded-2xl transition-colors duration-300"
              :class="
                service.featured
                  ? 'bg-white/20 text-white'
                  : 'bg-brand-soft text-brand group-hover:bg-brand group-hover:text-white'
              "
            >
              <component :is="service.icon" class="h-[23px] w-[23px]" :stroke-width="1.9" />
            </span>
            <span
              class="font-display text-[13px] font-extrabold tracking-[0.2em]"
              :class="service.featured ? 'text-white/70' : 'text-ink/25'"
            >
              {{ service.number }}
            </span>
          </div>

          <div class="relative mt-7">
            <p
              class="text-[10.5px] font-extrabold uppercase tracking-[0.17em]"
              :class="service.featured ? 'text-white/80' : 'text-brand'"
            >
              {{ service.tag }}
            </p>
            <h3 class="mt-2.5 font-display text-[23px] font-extrabold leading-[1.12] tracking-[-0.035em]">
              {{ service.title }}
            </h3>
            <p
              class="mt-3 text-[13.5px] leading-relaxed"
              :class="service.featured ? 'text-white/85' : 'text-ink-soft'"
            >
              {{ service.description }}
            </p>
          </div>

          <a
            :href="buildWhatsappLink(`Halo, saya ingin bertanya tentang layanan ${service.title}.`)"
            class="relative mt-auto inline-flex items-center gap-2.5 pt-7 text-[13px] font-extrabold"
            :class="service.featured ? 'text-white' : 'text-ink'"
          >
            <span>Tanya layanan</span>
            <span
              class="flex h-8 w-8 items-center justify-center rounded-full transition-all duration-300 group-hover:translate-x-1"
              :class="service.featured ? 'bg-white text-ink' : 'bg-ink text-white group-hover:bg-brand'"
            >
              <ArrowUpRight class="h-4 w-4" :stroke-width="2.4" />
            </span>
          </a>
        </article>
      </div>
    </div>
  </section>
</template>
