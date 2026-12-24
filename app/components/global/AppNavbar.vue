<script setup lang="ts">
import { ArrowUpRight, Menu, X } from 'lucide-vue-next'

const { settings } = useSettings()

const isScrolled = ref(false)
const mobileOpen = ref(false)
const activeSection = ref('beranda')

const navLinks = [
  { label: 'Beranda', href: '#beranda', id: 'beranda' },
  { label: 'Layanan', href: '#layanan', id: 'layanan' },
  { label: 'Proses', href: '#proses', id: 'proses' },
  { label: 'Keunggulan', href: '#keunggulan', id: 'keunggulan' },
  { label: 'Kontak', href: '#kontak', id: 'kontak' },
]

// Handler scroll di-throttle lewat rAF dan elemen section di-cache,
// supaya tidak ada layout thrashing (getBoundingClientRect berulang)
// di setiap event scroll.
let sections: { id: string; el: HTMLElement }[] = []
let scrollRaf = 0

const handleScroll = () => {
  if (scrollRaf) return
  scrollRaf = requestAnimationFrame(() => {
    scrollRaf = 0
    isScrolled.value = window.scrollY > 16

    let current = navLinks[0].id
    for (const section of sections) {
      if (section.el.getBoundingClientRect().top <= 170) {
        current = section.id
      }
    }

    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 8) {
      current = navLinks[navLinks.length - 1].id
    }

    activeSection.value = current
  })
}

const handleKeydown = (event: KeyboardEvent) => {
  if (event.key === 'Escape') mobileOpen.value = false
}

onMounted(() => {
  sections = navLinks.flatMap((link) => {
    const el = document.getElementById(link.id)
    return el ? [{ id: link.id, el }] : []
  })
  handleScroll()
  window.addEventListener('scroll', handleScroll, { passive: true })
  window.addEventListener('keydown', handleKeydown)
})

onUnmounted(() => {
  if (scrollRaf) cancelAnimationFrame(scrollRaf)
  window.removeEventListener('scroll', handleScroll)
  window.removeEventListener('keydown', handleKeydown)
})
</script>

<template>
  <header class="fixed inset-x-0 top-0 z-50 px-3 pt-3 sm:px-5 sm:pt-5 lg:px-8">
    <div class="mx-auto max-w-[1340px]">
      <!-- Floating white pill -->
      <div
        class="flex items-center justify-between gap-3 rounded-full border border-black/[0.06] bg-white/95 py-2 pl-5 pr-2 transition-shadow duration-300 lg:bg-white/92 lg:backdrop-blur-xl sm:pl-6 sm:pr-2.5"
        :class="
          isScrolled
            ? 'shadow-[0_20px_48px_-20px_rgba(52,32,10,0.32)]'
            : 'shadow-[0_14px_38px_-22px_rgba(52,32,10,0.22)]'
        "
      >
        <!-- Brand -->
        <a
          href="#beranda"
          class="group flex shrink-0 items-baseline gap-0.5 rounded-full text-[25px] font-extrabold leading-none tracking-[-0.055em] text-ink outline-none sm:text-[27px]"
          :aria-label="`${settings.companyName} — kembali ke beranda`"
          @click="mobileOpen = false"
        >
          <span>trijaya</span>
          <span class="text-brand transition-transform duration-300 group-hover:scale-125">.</span>
        </a>

        <!-- Desktop navigation -->
        <nav class="hidden flex-1 items-center justify-center gap-0.5 lg:flex" aria-label="Navigasi utama">
          <a
            v-for="link in navLinks"
            :key="link.id"
            :href="link.href"
            class="rounded-full px-3.5 py-2 text-[13.5px] font-semibold transition-colors duration-200 xl:px-4"
            :class="
              activeSection === link.id
                ? 'bg-[#f5f1ea] text-ink'
                : 'text-ink-soft hover:bg-[#f8f5f0] hover:text-ink'
            "
            :aria-current="activeSection === link.id ? 'true' : undefined"
          >
            {{ link.label }}
          </a>
        </nav>

        <!-- Right actions -->
        <div class="flex shrink-0 items-center gap-2">
          <a
            href="#kontak"
            class="hidden h-11 items-center rounded-full bg-[#f4efe8] px-5 text-[13px] font-bold text-ink transition-colors hover:bg-[#ebe4da] md:inline-flex"
          >
            Konsultasi
          </a>

          <a
            href="#kontak"
            class="group hidden h-11 items-center gap-2 rounded-full bg-ink pl-5 pr-2 text-[13px] font-bold text-white shadow-[0_12px_24px_-14px_rgba(23,21,17,0.8)] transition-colors hover:bg-brand sm:inline-flex"
            @click="mobileOpen = false"
          >
            <span>Minta Penawaran</span>
            <span
              class="flex h-7 w-7 items-center justify-center rounded-full bg-white/10 text-brand transition-all duration-300 group-hover:translate-x-0.5 group-hover:bg-white/20 group-hover:text-white"
            >
              <ArrowUpRight class="h-4 w-4" :stroke-width="2.4" />
            </span>
          </a>

          <button
            type="button"
            class="inline-flex h-11 w-11 items-center justify-center rounded-full bg-[#f4efe8] text-ink transition-colors hover:bg-[#ebe4da] focus:outline-none focus-visible:ring-2 focus-visible:ring-brand lg:hidden"
            :aria-expanded="mobileOpen"
            aria-controls="mobile-navigation"
            :aria-label="mobileOpen ? 'Tutup menu navigasi' : 'Buka menu navigasi'"
            @click="mobileOpen = !mobileOpen"
          >
            <X v-if="mobileOpen" class="h-5 w-5" />
            <Menu v-else class="h-5 w-5" />
          </button>
        </div>
      </div>

      <!-- Mobile drawer -->
      <Transition
        enter-active-class="transition duration-200 ease-out"
        enter-from-class="translate-y-[-8px] opacity-0"
        enter-to-class="translate-y-0 opacity-100"
        leave-active-class="transition duration-150 ease-in"
        leave-from-class="translate-y-0 opacity-100"
        leave-to-class="translate-y-[-8px] opacity-0"
      >
        <div
          v-if="mobileOpen"
          id="mobile-navigation"
          class="mt-2 rounded-[28px] border border-black/[0.06] bg-white p-3 shadow-[0_30px_70px_-25px_rgba(52,32,10,0.35)] lg:hidden"
        >
          <nav class="flex flex-col gap-1" aria-label="Navigasi seluler">
            <a
              v-for="link in navLinks"
              :key="link.id"
              :href="link.href"
              class="flex items-center justify-between rounded-2xl px-4 py-3 text-[15px] font-bold transition-colors"
              :class="
                activeSection === link.id
                  ? 'bg-[#f5f1ea] text-ink'
                  : 'text-ink-soft hover:bg-[#f8f5f0] hover:text-ink'
              "
              @click="mobileOpen = false"
            >
              <span>{{ link.label }}</span>
              <span
                class="h-1.5 w-1.5 rounded-full transition-colors"
                :class="activeSection === link.id ? 'bg-brand' : 'bg-transparent'"
              />
            </a>
          </nav>

          <div class="mt-2 grid grid-cols-2 gap-2 border-t border-black/[0.06] pt-3">
            <a
              href="#kontak"
              class="inline-flex h-12 items-center justify-center rounded-full bg-[#f4efe8] px-4 text-[13px] font-bold text-ink"
              @click="mobileOpen = false"
            >
              Konsultasi
            </a>
            <a
              href="#kontak"
              class="inline-flex h-12 items-center justify-center gap-1.5 rounded-full bg-ink px-4 text-[13px] font-bold text-white"
              @click="mobileOpen = false"
            >
              <span>Minta Penawaran</span>
              <ArrowUpRight class="h-4 w-4 text-brand" :stroke-width="2.4" />
            </a>
          </div>
        </div>
      </Transition>
    </div>
  </header>
</template>
