<script setup lang="ts">
import type { WatchStopHandle } from 'vue'
import { createDefaultContent, type SiteContent } from '#shared/content'

const { initLenis, destroyLenis } = useLenis()
const appReady = useState('app-ready', () => false)
const siteContent = useState<SiteContent>('site-content', () => createDefaultContent())

// Muat konten situs dari TiDB lewat /api/content sebelum halaman dirender.
// Bila database belum siap, endpoint mengembalikan konten bawaan.
const { data: fetchedContent } = await useFetch<SiteContent>('/api/content', {
  key: 'site-content',
  default: () => createDefaultContent(),
})
if (fetchedContent.value) siteContent.value = fetchedContent.value

// Lenis baru dijalankan setelah loading screen selesai agar tidak ada
// perebutan kontrol scroll selama animasi pembuka berlangsung.
let stopReadyWatch: WatchStopHandle | null = null

onMounted(() => {
  stopReadyWatch = watch(
    appReady,
    (ready) => {
      if (!ready) return
      initLenis()
      stopReadyWatch?.()
      stopReadyWatch = null
    },
    { immediate: true },
  )
})

onUnmounted(() => {
  stopReadyWatch?.()
  destroyLenis()
})
</script>

<template>
  <div class="flex min-h-screen flex-col overflow-x-clip bg-cream text-ink">
    <AppLoadingScreen />
    <AppNavbar />
    <main class="flex-1">
      <slot />
    </main>
    <AppFooter />
    <FloatingWhatsapp />
  </div>
</template>
