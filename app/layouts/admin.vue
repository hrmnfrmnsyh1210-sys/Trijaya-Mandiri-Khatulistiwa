<script setup lang="ts">
// Panel admin tidak boleh terindeks mesin pencari.
useSeoMeta({
  title: 'Admin — PT Trijaya Mandiri Khatulistiwa',
  robots: 'noindex, nofollow',
})

import {
  ArrowUpRight,
  Camera,
  ClipboardList,
  ExternalLink,
  FileBarChart2,
  FileSpreadsheet,
  FileText,
  Layers,
  LayoutDashboard,
  ListChecks,
  LogOut,
  Menu,
  MessageSquareText,
  ReceiptText,
  Settings,
  Sparkles,
  Truck,
  Users,
  Wallet,
  X,
} from 'lucide-vue-next'
import { parseHiddenAdminMenus, type SiteSettings } from '#shared/content'

const route = useRoute()
const { user, clear } = useUserSession()

const hiddenMenusState = useState<string[]>('admin-hidden-menus', () => [])
const { data: sidebarSettings } = await useFetch<SiteSettings>('/api/admin/settings', {
  key: 'admin-sidebar-settings',
})

watch(
  sidebarSettings,
  (value) => {
    if (value) {
      hiddenMenusState.value = parseHiddenAdminMenus(value.hiddenAdminMenus)
    }
  },
  { immediate: true },
)

const mobileOpen = ref(false)
const loggingOut = ref(false)

const navSections = [
  {
    title: 'Utama',
    items: [
      { label: 'Dashboard', to: '/admin', icon: LayoutDashboard, exact: true },
    ],
  },
  {
    title: 'Dokumen & Pelanggan',
    items: [
      { label: 'Penawaran', to: '/admin/penawaran', icon: FileText },
      { label: 'Invoice', to: '/admin/invoice', icon: ReceiptText },
      { label: 'Laporan Invoice', to: '/admin/invoice/laporan', icon: FileBarChart2 },
      { label: 'Pelanggan', to: '/admin/pelanggan', icon: Users },
    ],
  },
  {
    title: 'Operasional & Armada',
    items: [
      { label: 'Muatan', to: '/admin/muatan', icon: ClipboardList },
      { label: 'Slip Gaji Supir', to: '/admin/muatan/slip', icon: FileSpreadsheet },
      { label: 'Bukti Kontainer', to: '/admin/bukti-kontainer', icon: Camera },
      { label: 'Pengeluaran Kendaraan', to: '/admin/pengeluaran', icon: Wallet },
      { label: 'Laporan Pengeluaran', to: '/admin/pengeluaran/laporan', icon: FileBarChart2 },
      { label: 'Armada Kendaraan', to: '/admin/kendaraan', icon: Truck },
    ],
  },
  {
    title: 'Kelola Situs',
    items: [
      { label: 'Pengaturan Situs', to: '/admin/pengaturan', icon: Settings },
      { label: 'Layanan', to: '/admin/layanan', icon: Layers },
      { label: 'Proses Pengiriman', to: '/admin/proses', icon: ListChecks },
      { label: 'Keunggulan', to: '/admin/keunggulan', icon: Sparkles },
      { label: 'Pesan Masuk', to: '/admin/pesan', icon: MessageSquareText },
    ],
  },
]

type NavItem = (typeof navSections)[number]['items'][number]

const visibleNavSections = computed(() => {
  const hidden = new Set(hiddenMenusState.value)
  return navSections
    .map((section) => ({
      ...section,
      items: section.items.filter(
        (item) => item.to === '/admin' || item.to === '/admin/pengaturan' || !hidden.has(item.to),
      ),
    }))
    .filter((section) => section.items.length > 0)
})

const isActive = (item: NavItem) => {
  if ('exact' in item && item.exact) return route.path === item.to
  if (item.to === '/admin/invoice' && route.path.startsWith('/admin/invoice/laporan')) return false
  if (item.to === '/admin/pengeluaran' && route.path.startsWith('/admin/pengeluaran/laporan')) return false
  if (item.to === '/admin/muatan' && route.path.startsWith('/admin/muatan/slip')) return false
  return route.path === item.to || route.path.startsWith(`${item.to}/`)
}

const initials = computed(() => {
  const source = user.value?.name || user.value?.email || 'A'
  const parts = source.replace(/[^\p{L}\p{N}\s.@_-]/gu, '').split(/[\s.@_-]+/).filter(Boolean)
  const letters = parts.slice(0, 2).map((part) => part.charAt(0).toUpperCase()).join('')
  return letters || 'A'
})

watch(
  () => route.fullPath,
  () => {
    mobileOpen.value = false
  },
)

const handleLogout = async () => {
  if (loggingOut.value) return
  loggingOut.value = true
  try {
    await $fetch('/api/auth/logout', { method: 'POST' })
  } catch {
    // abaikan; sesi lokal tetap dibersihkan
  }
  try {
    await clear()
  } catch {
    // abaikan
  }
  await navigateTo('/admin/login')
}

useHead({
  meta: [{ name: 'robots', content: 'noindex, nofollow' }],
})
</script>

<template>
  <div class="min-h-screen bg-[#f6f2ec] text-ink lg:flex">
    <!-- Top bar mobile -->
    <header
      class="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-black/[0.06] bg-white/90 px-4 py-3 lg:hidden"
    >
      <NuxtLink to="/admin" class="flex items-baseline gap-0.5 font-display text-[23px] font-extrabold leading-none tracking-[-0.055em] text-ink">
        <span>trijaya</span>
        <span class="text-brand">.</span>
      </NuxtLink>
      <button
        type="button"
        class="inline-flex h-10 items-center gap-2 rounded-full bg-ink px-4 text-[12.5px] font-bold text-white"
        :aria-expanded="mobileOpen"
        aria-controls="admin-sidebar"
        @click="mobileOpen = true"
      >
        <Menu class="h-4 w-4" />
        Menu
      </button>
    </header>

    <!-- Backdrop mobile -->
    <Transition
      enter-active-class="transition duration-200 ease-out"
      enter-from-class="opacity-0"
      leave-active-class="transition duration-150 ease-in"
      leave-to-class="opacity-0"
    >
      <div
        v-if="mobileOpen"
        class="fixed inset-0 z-40 bg-ink/55 backdrop-blur-sm lg:hidden"
        aria-hidden="true"
        @click="mobileOpen = false"
      />
    </Transition>

    <!-- Sidebar -->
    <aside
      id="admin-sidebar"
      class="fixed inset-y-0 left-0 z-50 flex w-[276px] flex-col overflow-hidden bg-ink text-white transition-transform duration-300 ease-out lg:sticky lg:top-0 lg:h-screen lg:shrink-0 lg:translate-x-0"
      :class="mobileOpen ? 'translate-x-0' : '-translate-x-full'"
    >
      <div
        class="pointer-events-none absolute -left-20 top-0 h-72 w-72 rounded-full glow-fade text-brand/25"
        aria-hidden="true"
      />
      <div
        class="pointer-events-none absolute -bottom-24 -right-16 h-72 w-72 rounded-full glow-fade text-brand/10"
        aria-hidden="true"
      />
      <div class="noise-overlay pointer-events-none absolute inset-0 opacity-[0.05]" aria-hidden="true" />

      <div class="relative flex items-center justify-between px-6 pb-5 pt-6">
        <div>
          <NuxtLink to="/admin" class="inline-flex items-baseline gap-0.5 font-display text-[28px] font-extrabold leading-none tracking-[-0.055em] text-white">
            <span>trijaya</span>
            <span class="text-brand">.</span>
          </NuxtLink>
          <p class="mt-2 inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.06] px-2.5 py-1 text-[9.5px] font-extrabold uppercase tracking-[0.18em] text-brand">
            <span class="h-1.5 w-1.5 rounded-full bg-brand" />
            Panel Admin
          </p>
        </div>
        <button
          type="button"
          class="flex h-9 w-9 items-center justify-center rounded-full bg-white/[0.08] text-white/70 transition hover:bg-white/15 hover:text-white lg:hidden"
          aria-label="Tutup menu"
          @click="mobileOpen = false"
        >
          <X class="h-4 w-4" />
        </button>
      </div>

      <nav class="no-scrollbar relative flex-1 space-y-5 overflow-y-auto px-4 py-4" aria-label="Navigasi admin">
        <div v-for="section in visibleNavSections" :key="section.title" class="space-y-1">
          <p class="px-3 pb-2 text-[10px] font-extrabold uppercase tracking-[0.2em] text-white/35">
            {{ section.title }}
          </p>
          <NuxtLink
            v-for="item in section.items"
            :key="item.to"
            :to="item.to"
            class="group flex items-center gap-3 rounded-2xl px-3.5 py-3 text-[13.5px] font-bold transition-all duration-200"
            :class="
              isActive(item)
                ? 'bg-brand text-white shadow-[0_16px_32px_-16px_rgba(0,148,68,0.9)]'
                : 'text-white/65 hover:bg-white/[0.07] hover:text-white'
            "
            :aria-current="isActive(item) ? 'page' : undefined"
          >
            <component :is="item.icon" class="h-[18px] w-[18px] shrink-0" :stroke-width="2.1" />
            <span>{{ item.label }}</span>
            <ArrowUpRight
              v-if="isActive(item)"
              class="ml-auto h-4 w-4 opacity-80"
              :stroke-width="2.4"
            />
          </NuxtLink>
        </div>
      </nav>

      <div class="relative space-y-3 border-t border-white/10 px-4 py-4">
        <a
          href="/"
          target="_blank"
          rel="noopener noreferrer"
          class="flex items-center justify-between gap-2 rounded-2xl bg-white/[0.06] px-4 py-3 text-[12.5px] font-bold text-white/80 transition hover:bg-white/[0.12] hover:text-white"
        >
          <span class="inline-flex items-center gap-2">
            <ExternalLink class="h-4 w-4 text-brand" :stroke-width="2.2" />
            Lihat situs
          </span>
          <ArrowUpRight class="h-4 w-4 text-white/40" :stroke-width="2.2" />
        </a>

        <div class="flex items-center gap-3 rounded-2xl bg-white/[0.04] p-3">
          <span
            class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-soft text-[13px] font-extrabold text-brand-dark"
          >
            {{ initials }}
          </span>
          <div class="min-w-0 flex-1">
            <p class="truncate text-[13px] font-extrabold text-white">{{ user?.name || 'Administrator' }}</p>
            <p class="truncate text-[11px] text-white/45">{{ user?.email }}</p>
          </div>
          <button
            type="button"
            class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/[0.08] text-white/70 transition hover:bg-red-500/20 hover:text-red-200"
            :disabled="loggingOut"
            aria-label="Keluar dari panel admin"
            title="Keluar"
            @click="handleLogout"
          >
            <LogOut class="h-4 w-4" :stroke-width="2.2" />
          </button>
        </div>
      </div>
    </aside>

    <!-- Konten -->
    <div class="flex min-w-0 flex-1 flex-col">
      <main class="flex-1 px-4 py-6 sm:px-6 sm:py-8 lg:px-10 lg:py-10">
        <div class="mx-auto w-full max-w-[1120px]">
          <slot />
        </div>
      </main>
    </div>

    <AdminToasts />
  </div>
</template>
