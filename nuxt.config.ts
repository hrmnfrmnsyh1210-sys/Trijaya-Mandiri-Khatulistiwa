import tailwindcss from '@tailwindcss/vite'

export default defineNuxtConfig({
  compatibilityDate: '2025-03-01',
  devtools: { enabled: false },

  modules: ['nuxt-auth-utils'],

  css: ['~/assets/css/main.css'],

  vite: {
    plugins: [tailwindcss()],
  },

  nitro: {
    // Vercel men-set env VERCEL=1 saat build; selain itu default Cloudflare.
    // Override kapan pun lewat env NITRO_PRESET (mis. NITRO_PRESET=vercel).
    preset: process.env.NITRO_PRESET || (process.env.VERCEL ? 'vercel' : 'cloudflare_module'),
    cloudflare: {
      deployConfig: true,
      nodeCompat: true,
    },
  },

  runtimeConfig: {
    databaseUrl: process.env.DATABASE_URL || '',
    public: {
      r2BaseUrl: process.env.NUXT_PUBLIC_R2_BASE_URL || '',
      // Domain kanonis untuk SEO (canonical, OpenGraph, sitemap).
      // Override kapan pun lewat env NUXT_PUBLIC_SITE_URL.
      siteUrl: process.env.NUXT_PUBLIC_SITE_URL || 'https://www.tjmk.biz.id',
    },
  },

  app: {
    head: {
      htmlAttrs: { lang: 'id' },
      title: 'PT Trijaya Mandiri Khatulistiwa — Kirim Apa Saja, Ke Mana Saja',
      meta: [
        { charset: 'utf-8' },
        { name: 'viewport', content: 'width=device-width, initial-scale=1' },
        { name: 'theme-color', content: '#f1f5f0' },
        {
          name: 'description',
          content:
            'PT Trijaya Mandiri Khatulistiwa melayani pengiriman barang di Kalimantan Barat secara profesional, terukur, dan mudah dihubungi — dari gudang Anda hingga tujuan.',
        },
        {
          name: 'keywords',
          content:
            'Trijaya Mandiri, PT Trijaya Mandiri Khatulistiwa, jasa pengiriman Kalimantan Barat, ekspedisi Pontianak, kirim barang Kalimantan Barat, logistik Kalimantan Barat, pengiriman darat, distribusi barang, muatan kontainer',
        },
        { name: 'author', content: 'PT Trijaya Mandiri Khatulistiwa' },
      ],
      link: [
        { rel: 'icon', href: '/favicon.ico', sizes: '48x48' },
        { rel: 'icon', type: 'image/png', sizes: '32x32', href: '/favicon-32x32.png' },
        { rel: 'icon', type: 'image/png', sizes: '192x192', href: '/icon-192.png' },
        { rel: 'apple-touch-icon', sizes: '180x180', href: '/apple-touch-icon.png' },
        { rel: 'preload', as: 'image', type: 'image/png', href: '/images/loading-truck-poster.png' },
        { rel: 'preload', as: 'image', type: 'image/png', href: '/images/hero-trijaya-hub-v2.png' },
        { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
        { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossorigin: '' },
        {
          rel: 'stylesheet',
          href: 'https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@300;400;500;600;700;800&display=swap',
        },
      ],
    },
  },
})
