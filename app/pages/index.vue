<script setup lang="ts">
const config = useRuntimeConfig()
const requestUrl = useRequestURL()
const siteOrigin = (config.public.siteUrl || requestUrl.origin).replace(/\/$/, '')
const canonicalUrl = `${siteOrigin}/`
const ogImageUrl = `${siteOrigin}/images/og-image.jpg`

const { settings, services } = useSettings()

const pageTitle = 'PT Trijaya Mandiri Khatulistiwa — Kirim Apa Saja, Ke Mana Saja'
const pageDescription =
  'PT Trijaya Mandiri Khatulistiwa (Trijaya Mandiri) melayani pengiriman barang di Kalimantan Barat secara profesional, terukur, dan mudah dihubungi — dari gudang Anda hingga tujuan.'

useSeoMeta({
  title: pageTitle,
  description: pageDescription,
  keywords:
    'Trijaya Mandiri, PT Trijaya Mandiri Khatulistiwa, jasa pengiriman Kalimantan Barat, ekspedisi Pontianak, kirim barang Kalimantan Barat, logistik Kalimantan Barat, pengiriman darat, distribusi barang, muatan kontainer',
  robots: 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
  ogType: 'website',
  ogSiteName: 'PT Trijaya Mandiri Khatulistiwa',
  ogTitle: 'PT Trijaya Mandiri Khatulistiwa — Logistik Kalimantan Barat',
  ogDescription:
    'Kirim apa saja, ke mana saja. Layanan pengiriman darat, distribusi barang, muatan kontainer, dan koordinasi jalur laut di Kalimantan Barat.',
  ogUrl: canonicalUrl,
  ogImage: ogImageUrl,
  ogImageAlt: 'PT Trijaya Mandiri Khatulistiwa — layanan logistik Kalimantan Barat',
  ogImageWidth: 1200,
  ogImageHeight: 630,
  twitterCard: 'summary_large_image',
  twitterTitle: pageTitle,
  twitterDescription: pageDescription,
  twitterImage: ogImageUrl,
  twitterImageAlt: 'PT Trijaya Mandiri Khatulistiwa — layanan logistik Kalimantan Barat',
})

useHead({
  link: [{ rel: 'canonical', href: canonicalUrl }],
})

// Data terstruktur LocalBusiness agar Google mengenali perusahaan
// sebagai entitas resmi (nama, kontak, alamat, layanan).
const clean = (value: string | undefined) =>
  value && !value.includes('[') ? value : undefined

const phoneRaw = clean(settings.value.whatsappNumber)?.replace(/\D/g, '')
const phoneIntl = phoneRaw
  ? `+${phoneRaw.startsWith('0') ? `62${phoneRaw.slice(1)}` : phoneRaw}`
  : undefined

const localBusiness: Record<string, unknown> = {
  '@context': 'https://schema.org',
  '@type': 'LocalBusiness',
  '@id': `${canonicalUrl}#localbusiness`,
  name: settings.value.companyName,
  alternateName: 'Trijaya Mandiri',
  disambiguatingDescription:
    'PT Trijaya Mandiri Khatulistiwa adalah perusahaan logistik dan jasa pengiriman barang yang berbasis di Pontianak, Kalimantan Barat — bukan bisnis percetakan.',
  description: pageDescription,
  url: canonicalUrl,
  logo: `${siteOrigin}/images/logo-tjmk.png`,
  image: ogImageUrl,
  slogan: 'Kirim Apa Saja, Ke Mana Saja',
  areaServed: {
    '@type': 'State',
    name: 'Kalimantan Barat',
  },
}

if (phoneIntl) localBusiness.telephone = phoneIntl
const businessEmail = clean(settings.value.letterheadEmail) || clean(settings.value.email)
if (businessEmail) localBusiness.email = businessEmail
const streetAddress =
  clean(settings.value.letterheadAddress) || clean(settings.value.address)
if (streetAddress) {
  localBusiness.address = {
    '@type': 'PostalAddress',
    streetAddress,
    addressLocality: clean(settings.value.city) || 'Pontianak',
    addressRegion: 'Kalimantan Barat',
    addressCountry: 'ID',
  }
}
const workingHours = clean(settings.value.workingHours)
if (workingHours) localBusiness.openingHours = workingHours
const npwp = clean(settings.value.npwp)?.replace(/\D/g, '')
if (npwp) localBusiness.taxID = npwp

const signerName = clean(settings.value.signerName)
if (signerName) {
  localBusiness.founder = {
    '@type': 'Person',
    name: signerName,
    jobTitle: clean(settings.value.signerTitle) || 'Direktur Utama',
  }
}

localBusiness.employee = [
  {
    '@type': 'Person',
    name: 'Herman Firmansyah',
    jobTitle: 'IT Specialist',
    description: 'Spesialis teknologi informasi di PT Trijaya Mandiri Khatulistiwa.',
    worksFor: { '@id': `${canonicalUrl}#localbusiness` },
  },
]

if (services.value.length) {
  localBusiness.hasOfferCatalog = {
    '@type': 'OfferCatalog',
    name: 'Layanan Pengiriman',
    itemListElement: services.value.map((service) => ({
      '@type': 'Offer',
      itemOffered: {
        '@type': 'Service',
        name: service.title,
        description: service.description,
      },
    })),
  }
}

useHead({
  script: [
    {
      type: 'application/ld+json',
      innerHTML: JSON.stringify(localBusiness),
    },
  ],
})
</script>

<template>
  <div>
    <HomeHeroSection />
    <HomeSceneServices />
    <HomeSceneLoadContainer />
    <HomeSceneJourney />
    <HomeSceneClosing />
  </div>
</template>
