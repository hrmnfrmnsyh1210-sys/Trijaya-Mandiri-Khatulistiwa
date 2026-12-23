<script setup lang="ts">
import {
  ArrowUpRight,
  CheckCircle2,
  Database,
  FileText,
  Layers,
  ListChecks,
  MessageSquareText,
  ReceiptText,
  RefreshCw,
  Settings,
  Sparkles,
} from 'lucide-vue-next'
import { DOCUMENT_STATUS_LABELS, formatRupiah, type DocumentStatus } from '#shared/documents'

useHead({ title: 'Dashboard · Admin Trijaya Mandiri' })
definePageMeta({ layout: 'admin', middleware: 'auth' })

interface OverviewInquiry {
  id: number
  name: string
  origin: string
  destination: string
  status: string
  createdAt: string
}

interface Overview {
  database: string
  stats: {
    services: number
    activeServices: number
    steps: number
    activeSteps: number
    advantages: number
    activeAdvantages: number
    inquiries: number
    newInquiries: number
    processedInquiries: number
    doneInquiries: number
    quotations: number
    quotationsWaiting: number
    approvedQuotations: number
    invoices: number
    unpaidInvoices: number
    paidInvoices: number
    outstandingAmount: number
  }
  recentInquiries: OverviewInquiry[]
  recentDocuments: Array<{
    id: number
    type: string
    number: string
    docDate: string
    status: string
    customerName: string
    total: number
  }>
}

const { user } = useUserSession()
const { data, pending, error, refresh } = await useFetch<Overview>('/api/admin/overview')

const statusLabel: Record<string, string> = {
  baru: 'Baru',
  diproses: 'Diproses',
  selesai: 'Selesai',
}

const statusClass: Record<string, string> = {
  baru: 'bg-brand-soft text-brand-dark',
  diproses: 'bg-[#eef2fb] text-[#3f5aa6]',
  selesai: 'bg-[#e8f3e6] text-[#3f6b3a]',
}

const cards = computed(() => {
  const stats = data.value?.stats
  return [
    {
      label: 'Layanan',
      value: stats ? String(stats.services) : '—',
      sub: stats ? `${stats.activeServices} aktif tampil di situs` : 'Memuat data...',
      icon: Layers,
      to: '/admin/layanan',
      iconClass: 'bg-brand-soft text-brand',
    },
    {
      label: 'Langkah Proses',
      value: stats ? String(stats.steps) : '—',
      sub: stats ? `${stats.activeSteps} aktif tampil di situs` : 'Memuat data...',
      icon: ListChecks,
      to: '/admin/proses',
      iconClass: 'bg-[#eef4ea] text-[#4f6b45]',
    },
    {
      label: 'Keunggulan',
      value: stats ? String(stats.advantages) : '—',
      sub: stats ? `${stats.activeAdvantages} aktif tampil di situs` : 'Memuat data...',
      icon: Sparkles,
      to: '/admin/keunggulan',
      iconClass: 'bg-[#eef2fb] text-[#3f5aa6]',
    },
    {
      label: 'Pesan Masuk',
      value: stats ? String(stats.inquiries) : '—',
      sub: stats ? `${stats.newInquiries} baru menunggu ditindaklanjuti` : 'Memuat data...',
      icon: MessageSquareText,
      to: '/admin/pesan',
      iconClass: 'bg-ink text-white',
    },
    {
      label: 'Surat Penawaran',
      value: stats ? String(stats.quotations) : '—',
      sub: stats ? `${stats.approvedQuotations} disetujui · ${stats.quotationsWaiting} menunggu` : 'Memuat data...',
      icon: FileText,
      to: '/admin/penawaran',
      iconClass: 'bg-brand-soft text-brand',
    },
    {
      label: 'Invoice',
      value: stats ? String(stats.invoices) : '—',
      sub: stats
        ? `${stats.unpaidInvoices} belum lunas · sisa ${formatRupiah(stats.outstandingAmount)}`
        : 'Memuat data...',
      icon: ReceiptText,
      to: '/admin/invoice',
      iconClass: 'bg-[#eef2fb] text-[#3f5aa6]',
    },
  ]
})

const docStatusClass: Record<string, string> = {
  draft: 'bg-black/[0.06] text-ink-soft',
  terkirim: 'bg-[#eef2fb] text-[#3f5aa6]',
  disetujui: 'bg-[#e8f3e6] text-[#3f6b3a]',
  ditolak: 'bg-[#fdecec] text-[#b42318]',
  belum_bayar: 'bg-brand-soft text-brand-dark',
  sebagian: 'bg-[#fff1d6] text-[#9a5b00]',
  lunas: 'bg-[#e8f3e6] text-[#3f6b3a]',
  batal: 'bg-black/[0.06] text-ink-soft',
}

const quickLinks = [
  { label: 'Edit pengaturan situs', hint: 'Kontak, alamat, tagline', to: '/admin/pengaturan', icon: Settings },
  { label: 'Buat surat penawaran', hint: 'Penawaran harga untuk pelanggan', to: '/admin/penawaran/baru', icon: FileText },
  { label: 'Buat invoice', hint: 'Tagihan & status pembayaran', to: '/admin/invoice/baru', icon: ReceiptText },
  { label: 'Kelola layanan', hint: 'Kartu layanan di beranda', to: '/admin/layanan', icon: Layers },
  { label: 'Kelola proses pengiriman', hint: 'Empat langkah kerja', to: '/admin/proses', icon: ListChecks },
  { label: 'Kelola keunggulan', hint: 'Alasan memilih Trijaya', to: '/admin/keunggulan', icon: Sparkles },
]
</script>

<template>
  <div>
    <AdminPageHeader
      eyebrow="Ringkasan"
      title="Dashboard"
      :description="`Halo ${user?.name || 'Administrator'}, pantau konten situs dan permintaan penawaran yang masuk dari satu tempat.`"
    >
      <template #actions>
        <button type="button" class="admin-btn admin-btn--soft" :disabled="pending" @click="refresh()">
          <RefreshCw class="h-4 w-4" :class="pending ? 'animate-spin' : ''" :stroke-width="2.2" />
          <span>Muat ulang</span>
        </button>
        <a href="/" target="_blank" rel="noopener noreferrer" class="admin-btn admin-btn--ink">
          <span>Lihat situs</span>
          <ArrowUpRight class="h-4 w-4 text-brand" :stroke-width="2.4" />
        </a>
      </template>
    </AdminPageHeader>

    <!-- Error -->
    <div v-if="error && !data" class="admin-card flex flex-col items-start gap-3 p-6 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <p class="text-sm font-extrabold text-ink">Gagal memuat ringkasan dari TiDB.</p>
        <p class="mt-1 text-[13px] text-ink-soft">{{ getApiErrorMessage(error, 'Periksa koneksi database lalu coba lagi.') }}</p>
      </div>
      <button type="button" class="admin-btn admin-btn--soft admin-btn--sm" @click="refresh()">Coba lagi</button>
    </div>

    <template v-else>
      <!-- Stat cards -->
      <div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <NuxtLink
          v-for="card in cards"
          :key="card.label"
          :to="card.to"
          class="admin-card group flex flex-col p-5 transition-all duration-300 hover:-translate-y-1 hover:border-brand/25 hover:shadow-[0_26px_55px_-34px_rgba(60,36,10,0.4)] sm:p-6"
        >
          <div class="flex items-start justify-between">
            <span class="flex h-11 w-11 items-center justify-center rounded-2xl" :class="card.iconClass">
              <component :is="card.icon" class="h-5 w-5" :stroke-width="2.1" />
            </span>
            <ArrowUpRight
              class="h-4 w-4 text-ink-mute transition-all duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-brand"
              :stroke-width="2.4"
            />
          </div>
          <p
            v-if="pending && !data"
            class="mt-5 h-10 w-16 animate-pulse rounded-xl bg-cream"
          />
          <p v-else class="mt-5 font-display text-[38px] font-extrabold leading-none tracking-[-0.05em] text-ink">
            {{ card.value }}
          </p>
          <p class="mt-2.5 font-display text-[15px] font-extrabold tracking-[-0.02em] text-ink">{{ card.label }}</p>
          <p class="mt-1 text-[12px] leading-relaxed text-ink-soft">{{ card.sub }}</p>
        </NuxtLink>
      </div>

      <div class="mt-5 grid gap-5 lg:grid-cols-[1.25fr_0.75fr]">
        <!-- Pesan terbaru -->
        <section class="admin-card flex flex-col overflow-hidden">
          <div class="flex items-center justify-between gap-4 border-b border-black/[0.06] px-6 py-5">
            <div>
              <h2 class="font-display text-[19px] font-extrabold tracking-[-0.03em] text-ink">Pesan terbaru</h2>
              <p class="mt-1 text-[12.5px] text-ink-soft">Permintaan penawaran yang dikirim lewat formulir situs.</p>
            </div>
            <span class="admin-badge shrink-0 bg-brand-soft text-brand-dark">
              {{ data?.stats.newInquiries ?? 0 }} baru
            </span>
          </div>

          <div v-if="pending && !data" class="space-y-3 p-6">
            <div v-for="n in 3" :key="n" class="h-16 animate-pulse rounded-2xl bg-cream" />
          </div>

          <div v-else-if="!data?.recentInquiries?.length" class="flex flex-1 flex-col items-center justify-center px-6 py-12 text-center">
            <span class="flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-soft text-brand">
              <MessageSquareText class="h-6 w-6" :stroke-width="2" />
            </span>
            <h3 class="mt-4 font-display text-[17px] font-extrabold text-ink">Belum ada pesan masuk</h3>
            <p class="mt-1.5 max-w-xs text-[13px] leading-relaxed text-ink-soft">
              Permintaan penawaran dari pengunjung situs akan tampil di sini.
            </p>
          </div>

          <ul v-else class="divide-y divide-black/[0.05]">
            <li v-for="item in data.recentInquiries" :key="item.id">
              <NuxtLink
                :to="{ path: '/admin/pesan', query: { id: item.id } }"
                class="flex items-start gap-4 px-6 py-4 transition-colors hover:bg-[#fbf9f5]"
              >
                <span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-soft text-[13px] font-extrabold text-brand-dark">
                  {{ (item.name || '?').trim().charAt(0).toUpperCase() }}
                </span>
                <div class="min-w-0 flex-1">
                  <div class="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <p class="truncate text-[14px] font-extrabold text-ink">{{ item.name }}</p>
                    <span class="admin-badge" :class="statusClass[item.status] || 'bg-cream text-ink-soft'">
                      {{ statusLabel[item.status] || item.status }}
                    </span>
                  </div>
                  <p class="mt-1 truncate text-[12.5px] text-ink-soft">
                    {{ item.origin || 'Asal belum diisi' }} → {{ item.destination || 'Tujuan belum diisi' }}
                  </p>
                  <p class="mt-1 text-[11.5px] font-medium text-ink-mute">{{ formatDateTime(item.createdAt) }}</p>
                </div>
              </NuxtLink>
            </li>
          </ul>

          <div class="mt-auto border-t border-black/[0.06] bg-[#fbf9f5] px-6 py-3.5">
            <NuxtLink
              to="/admin/pesan"
              class="inline-flex items-center gap-1.5 text-[12.5px] font-extrabold text-brand transition hover:text-ink"
            >
              <span>Lihat semua pesan</span>
              <ArrowUpRight class="h-4 w-4" :stroke-width="2.4" />
            </NuxtLink>
          </div>
        </section>

        <!-- Akses cepat & status -->
        <div class="flex flex-col gap-5">
          <section class="admin-card p-6">
            <h2 class="font-display text-[19px] font-extrabold tracking-[-0.03em] text-ink">Akses cepat</h2>
            <div class="mt-4 grid gap-2">
              <NuxtLink
                v-for="link in quickLinks"
                :key="link.to"
                :to="link.to"
                class="group flex items-center gap-3 rounded-2xl border border-black/[0.05] bg-[#fbf9f5] px-4 py-3 transition-all duration-200 hover:border-brand/25 hover:bg-white"
              >
                <span class="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-ink shadow-sm transition-colors group-hover:bg-brand group-hover:text-white">
                  <component :is="link.icon" class="h-4 w-4" :stroke-width="2.2" />
                </span>
                <span class="min-w-0 flex-1">
                  <span class="block text-[13px] font-extrabold text-ink">{{ link.label }}</span>
                  <span class="block text-[11.5px] text-ink-mute">{{ link.hint }}</span>
                </span>
                <ArrowUpRight class="h-4 w-4 shrink-0 text-ink-mute transition group-hover:text-brand" :stroke-width="2.4" />
              </NuxtLink>
            </div>
          </section>

          <section class="admin-card relative overflow-hidden p-6">
            <div class="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-brand/10 blur-2xl" aria-hidden="true" />
            <div class="relative flex items-start gap-3">
              <span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-ink text-brand">
                <Database class="h-[18px] w-[18px]" :stroke-width="2.1" />
              </span>
              <div>
                <p class="text-[10.5px] font-extrabold uppercase tracking-[0.18em] text-ink-mute">Database</p>
                <p class="mt-1 font-display text-[16px] font-extrabold tracking-[-0.02em] text-ink">
                  {{ data?.database || 'TiDB Cloud Serverless' }}
                </p>
              </div>
            </div>
            <p class="relative mt-4 flex items-center gap-2 text-[12.5px] font-semibold text-ink-soft">
              <CheckCircle2 class="h-4 w-4 text-[#4f8a45]" :stroke-width="2.4" />
              <span>Terhubung &amp; tersinkron</span>
            </p>
            <p class="relative mt-2 text-[12px] leading-relaxed text-ink-mute">
              Konten situs publik dibaca langsung dari database setiap kali halaman dimuat.
            </p>
          </section>
        </div>
      </div>

      <!-- Dokumen terbaru -->
      <section class="admin-card mt-5 overflow-hidden">
        <div class="flex items-center justify-between gap-4 border-b border-black/[0.06] px-6 py-5">
          <div>
            <h2 class="font-display text-[19px] font-extrabold tracking-[-0.03em] text-ink">Dokumen terbaru</h2>
            <p class="mt-1 text-[12.5px] text-ink-soft">Penawaran dan invoice yang terakhir dibuat / diubah.</p>
          </div>
          <span v-if="data?.stats" class="admin-badge shrink-0 bg-brand-soft text-brand-dark">
            Sisa tagihan {{ formatRupiah(data.stats.outstandingAmount) }}
          </span>
        </div>
        <div v-if="!data?.recentDocuments?.length" class="px-6 py-10 text-center">
          <p class="text-[13px] font-semibold text-ink-soft">Belum ada penawaran atau invoice.</p>
          <div class="mt-4 flex flex-wrap justify-center gap-2">
            <NuxtLink to="/admin/penawaran/baru" class="admin-btn admin-btn--brand admin-btn--sm">Buat Penawaran</NuxtLink>
            <NuxtLink to="/admin/invoice/baru" class="admin-btn admin-btn--soft admin-btn--sm">Buat Invoice</NuxtLink>
          </div>
        </div>
        <ul v-else class="divide-y divide-black/[0.05]">
          <li v-for="item in data.recentDocuments" :key="item.id">
            <NuxtLink
              :to="item.type === 'invoice' ? `/admin/invoice/${item.id}` : `/admin/penawaran/${item.id}`"
              class="flex items-center gap-4 px-6 py-4 transition-colors hover:bg-[#fbf9f5]"
            >
              <span
                class="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl"
                :class="item.type === 'invoice' ? 'bg-ink text-brand' : 'bg-brand-soft text-brand'"
              >
                <component :is="item.type === 'invoice' ? ReceiptText : FileText" class="h-[18px] w-[18px]" :stroke-width="2" />
              </span>
              <div class="min-w-0 flex-1">
                <div class="flex flex-wrap items-center gap-2">
                  <p class="text-[13.5px] font-extrabold text-ink">{{ item.number }}</p>
                  <span class="admin-badge" :class="docStatusClass[item.status] || 'bg-cream text-ink-soft'">
                    {{ DOCUMENT_STATUS_LABELS[item.status as DocumentStatus] || item.status }}
                  </span>
                </div>
                <p class="mt-0.5 truncate text-[12.5px] text-ink-soft">{{ item.customerName }}</p>
              </div>
              <p class="shrink-0 font-display text-[15px] font-extrabold text-ink">{{ formatRupiah(item.total) }}</p>
            </NuxtLink>
          </li>
        </ul>
      </section>
    </template>
  </div>
</template>
