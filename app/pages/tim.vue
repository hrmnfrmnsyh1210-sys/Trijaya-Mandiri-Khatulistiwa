<script setup lang="ts">
const config = useRuntimeConfig()
const requestUrl = useRequestURL()
const siteOrigin = (config.public.siteUrl || requestUrl.origin).replace(/\/$/, '')
const canonicalUrl = `${siteOrigin}/tim`

const { settings, buildWhatsappLink } = useSettings()

const pageTitle = 'Tim Kami — PT Trijaya Mandiri Khatulistiwa | Trijaya Mandiri'
const pageDescription =
  'Kenali tim di balik PT Trijaya Mandiri Khatulistiwa — Rido Alfa Rizki selaku Direktur Utama dan Herman Firmansyah selaku IT Specialist yang menjaga sistem dan layanan digital perusahaan.'

useSeoMeta({
  title: pageTitle,
  description: pageDescription,
  keywords:
    'Herman Firmansyah, Rido Alfa Rizki, tim Trijaya Mandiri, PT Trijaya Mandiri Khatulistiwa, IT Specialist Trijaya Mandiri, Direktur Utama Trijaya Mandiri',
  robots: 'index, follow, max-image-preview:large, max-snippet:-1',
  ogType: 'profile',
  ogSiteName: 'PT Trijaya Mandiri Khatulistiwa',
  ogTitle: pageTitle,
  ogDescription: pageDescription,
  ogUrl: canonicalUrl,
  ogImage: `${siteOrigin}/images/og-image.jpg`,
  ogImageAlt: 'Tim PT Trijaya Mandiri Khatulistiwa',
  ogImageWidth: 1200,
  ogImageHeight: 630,
  twitterCard: 'summary_large_image',
  twitterTitle: pageTitle,
  twitterDescription: pageDescription,
  twitterImage: `${siteOrigin}/images/og-image.jpg`,
})

useHead({
  link: [{ rel: 'canonical', href: canonicalUrl }],
})

interface TeamMember {
  name: string
  role: string
  initials: string
  bio: string
}

const team: TeamMember[] = [
  {
    name: 'Rido Alfa Rizki',
    role: 'Direktur Utama',
    initials: 'RA',
    bio: 'Memimpin arah strategis PT Trijaya Mandiri Khatulistiwa dan memastikan setiap layanan pengiriman di Kalimantan Barat berjalan profesional, terukur, dan dapat diandalkan — dari gudang pelanggan hingga tujuan akhir.',
  },
  {
    name: 'Herman Firmansyah',
    role: 'IT Specialist',
    initials: 'HF',
    bio: 'Bertanggung jawab atas pengembangan dan pemeliharaan sistem teknologi informasi perusahaan — menjaga keandalan platform digital, keamanan data, dan kelancaran operasional layanan PT Trijaya Mandiri Khatulistiwa.',
  },
]

const teamSchema = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'ProfilePage',
      '@id': `${canonicalUrl}#halaman-tim`,
      url: canonicalUrl,
      name: pageTitle,
      description: pageDescription,
      mainEntity: {
        '@type': 'ItemList',
        itemListElement: team.map((member, index) => ({
          '@type': 'ListItem',
          position: index + 1,
          item: {
            '@type': 'Person',
            name: member.name,
            jobTitle: member.role,
            description: member.bio,
            worksFor: { '@id': `${siteOrigin}/#localbusiness` },
          },
        })),
      },
    },
    {
      '@type': 'BreadcrumbList',
      itemListElement: [
        {
          '@type': 'ListItem',
          position: 1,
          name: 'Beranda',
          item: `${siteOrigin}/`,
        },
        {
          '@type': 'ListItem',
          position: 2,
          name: 'Tim Kami',
          item: canonicalUrl,
        },
      ],
    },
  ],
}

useHead({
  script: [
    {
      type: 'application/ld+json',
      innerHTML: JSON.stringify(teamSchema),
    },
  ],
})

const consultHref = computed(() =>
  buildWhatsappLink(
    `Halo ${settings.value.companyName}, saya ingin berkonsultasi mengenai layanan pengiriman.`,
  ),
)
const consultExternal = computed(() => consultHref.value.startsWith('http'))
</script>

<template>
  <div class="bg-cream">
    <section class="relative overflow-hidden pb-16 pt-[120px] sm:pt-[136px] lg:pb-20">
      <div
        class="glow-fade pointer-events-none absolute -right-32 top-10 h-[420px] w-[420px] text-brand/[0.08]"
        aria-hidden="true"
      />
      <div class="relative mx-auto w-full max-w-[1100px] px-5 sm:px-8">
        <span
          class="inline-flex items-center gap-2 rounded-full border border-brand/15 bg-brand-soft px-3.5 py-1.5 text-[10.5px] font-extrabold uppercase tracking-[0.18em] text-brand-dark"
        >
          <span class="h-1.5 w-1.5 rounded-full bg-brand" />
          Tim Kami
        </span>
        <h1
          class="mt-5 max-w-[760px] font-display text-[clamp(2.3rem,5vw,4rem)] font-extrabold leading-[1.02] tracking-[-0.05em] text-ink"
        >
          Orang-orang di balik <span class="text-brand">Trijaya Mandiri.</span>
        </h1>
        <p class="mt-5 max-w-[640px] text-[15px] leading-relaxed text-ink-soft">
          {{ settings.companyName }} dijalankan oleh tim yang memadukan kepemimpinan operasional
          dan teknologi — memastikan setiap pengiriman di Kalimantan Barat ditangani serius dan
          didukung sistem yang andal.
        </p>

        <div class="mt-10 grid gap-5 sm:grid-cols-2 sm:gap-6">
          <article
            v-for="member in team"
            :key="member.name"
            class="relative overflow-hidden rounded-[28px] border border-black/[0.06] bg-white p-7 shadow-[0_18px_45px_-38px_rgba(60,36,10,0.4)] sm:p-8"
          >
            <div class="flex items-center gap-4">
              <span
                class="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-brand font-display text-xl font-extrabold text-white"
                aria-hidden="true"
              >
                {{ member.initials }}
              </span>
              <div>
                <h2 class="font-display text-[22px] font-extrabold leading-tight tracking-[-0.03em] text-ink">
                  {{ member.name }}
                </h2>
                <p class="mt-1 text-[12px] font-extrabold uppercase tracking-[0.16em] text-brand-dark">
                  {{ member.role }}
                </p>
              </div>
            </div>
            <p class="mt-5 text-[14px] leading-relaxed text-ink-soft">{{ member.bio }}</p>
          </article>
        </div>

        <div
          class="mt-10 flex flex-col items-start gap-5 rounded-[28px] bg-ink p-7 text-white sm:flex-row sm:items-center sm:justify-between sm:p-8"
        >
          <div>
            <h2 class="font-display text-[22px] font-extrabold tracking-[-0.03em]">
              Butuh layanan pengiriman?
            </h2>
            <p class="mt-1.5 max-w-[480px] text-[13.5px] leading-relaxed text-white/60">
              Tim kami siap membantu dari konsultasi rute hingga barang tiba di tujuan.
            </p>
          </div>
          <a
            :href="consultHref"
            :target="consultExternal ? '_blank' : undefined"
            :rel="consultExternal ? 'noopener noreferrer' : undefined"
            class="inline-flex h-12 shrink-0 items-center rounded-full bg-brand px-6 text-sm font-bold text-white transition-colors hover:bg-brand-dark"
          >
            Konsultasi via WhatsApp
          </a>
        </div>
      </div>
    </section>
  </div>
</template>
