<script setup lang="ts">
import {
  ArrowRight,
  FileBarChart2,
  FilePlus2,
  FileText,
  MessageCircle,
  Pencil,
  Plus,
  Printer,
  ReceiptText,
  RefreshCw,
  Search,
  Trash2,
} from 'lucide-vue-next'
import {
  buildDocumentWhatsappMessage,
  buildWhatsappLink,
  DOCUMENT_STATUS_LABELS,
  formatDateId,
  formatRupiah,
  type DocumentStatus,
  type DocumentSummary,
  type DocumentType,
} from '#shared/documents'

const props = defineProps<{ type: DocumentType }>()

const isInvoice = computed(() => props.type === 'invoice')
const config = computed(() =>
  isInvoice.value
    ? {
        label: 'Invoice',
        eyebrow: 'Dokumen',
        title: 'Kelola Invoice',
        description:
          'Buat dan kelola tagihan pelanggan. Cetak sebagai PDF, kirim ringkasan via WhatsApp, dan pantau status pembayaran.',
        createLabel: 'Buat Invoice',
        basePath: '/admin/invoice',
        statuses: ['belum_bayar', 'sebagian', 'lunas', 'batal'] as DocumentStatus[],
      }
    : {
        label: 'Penawaran',
        eyebrow: 'Dokumen',
        title: 'Kelola Penawaran',
        description:
          'Buat surat penawaran harga untuk calon pelanggan. Penawaran yang disetujui bisa langsung dikonversi menjadi invoice.',
        createLabel: 'Buat Penawaran',
        basePath: '/admin/penawaran',
        statuses: ['draft', 'terkirim', 'disetujui', 'ditolak'] as DocumentStatus[],
      },
)

useHead({ title: `${config.value.label} · Admin Trijaya Mandiri` })

const toast = useAdminToast()

const { data, pending, error, refresh } = await useFetch<DocumentSummary[]>('/api/admin/documents', {
  query: { type: props.type },
  key: `admin-documents-${props.type}`,
})

const { data: settingsData } = await useFetch<Record<string, string>>('/api/admin/settings', {
  key: 'admin-settings-docs',
})

const companyName = computed(() => settingsData.value?.companyName || 'PT Trijaya Mandiri Khatulistiwa')

const documents = computed(() => data.value ?? [])

const statusClass: Record<string, string> = {
  draft: 'bg-black/[0.06] text-ink-soft',
  terkirim: 'bg-[#eef2fb] text-[#3f5aa6]',
  disetujui: 'bg-[#e8f3e6] text-[#3f6b3a]',
  ditolak: 'bg-[#fdecec] text-[#b42318]',
  belum_bayar: 'bg-brand-soft text-brand-dark',
  sebagian: 'bg-[#fff1d6] text-[#9a5b00]',
  lunas: 'bg-[#e8f3e6] text-[#3f6b3a]',
  batal: 'bg-black/[0.06] text-ink-soft',
}

const statusLabel = DOCUMENT_STATUS_LABELS

const counts = computed(() => {
  const map: Record<string, number> = { semua: documents.value.length }
  for (const status of config.value.statuses) {
    map[status] = documents.value.filter((item) => item.status === status).length
  }
  return map
})

const filterTabs = computed(() => [
  { value: 'semua' as const, label: 'Semua', count: counts.value.semua },
  ...config.value.statuses.map((status) => ({
    value: status,
    label: DOCUMENT_STATUS_LABELS[status],
    count: counts.value[status] || 0,
  })),
])

const filter = ref<'semua' | DocumentStatus>('semua')
const search = ref('')

const filtered = computed(() => {
  const term = search.value.trim().toLowerCase()
  return documents.value.filter((item) => {
    if (filter.value !== 'semua' && item.status !== filter.value) return false
    if (!term) return true
    return [item.number, item.customerName, item.customerAttn, item.subject]
      .filter(Boolean)
      .some((value) => String(value).toLowerCase().includes(term))
  })
})

const summary = computed(() => {
  const list = documents.value
  const totalValue = list.reduce((sum, item) => sum + (Number(item.total) || 0), 0)
  if (isInvoice.value) {
    const open = list.filter((item) => item.status === 'belum_bayar' || item.status === 'sebagian')
    return [
      { label: 'Total invoice', value: String(list.length), hint: `${counts.value.lunas || 0} lunas` },
      { label: 'Belum tertagih', value: String(open.length), hint: 'Belum bayar / dibayar sebagian' },
      {
        label: 'Sisa tagihan',
        value: formatRupiah(open.reduce((sum, item) => sum + Math.max(item.total - item.paidAmount, 0), 0)),
        hint: 'Dari invoice yang masih terbuka',
      },
      { label: 'Nilai invoice', value: formatRupiah(totalValue), hint: 'Tidak termasuk yang dibatalkan' },
    ]
  }
  const approved = list.filter((item) => item.status === 'disetujui')
  const waiting = list.filter((item) => item.status === 'draft' || item.status === 'terkirim')
  return [
    { label: 'Total penawaran', value: String(list.length), hint: `${approved.length} disetujui` },
    { label: 'Menunggu keputusan', value: String(waiting.length), hint: 'Draft & terkirim' },
    {
      label: 'Nilai disetujui',
      value: formatRupiah(approved.reduce((sum, item) => sum + item.total, 0)),
      hint: 'Siap dikonversi menjadi invoice',
    },
    { label: 'Nilai penawaran', value: formatRupiah(totalValue), hint: 'Seluruh penawaran' },
  ]
})

/* ----------------------------- Aksi ----------------------------- */

const updatingId = ref<number | null>(null)

const statusOptions = computed(() =>
  config.value.statuses.map((status) => ({ value: status, label: DOCUMENT_STATUS_LABELS[status] })),
)

const updateStatus = async (item: DocumentSummary, status: DocumentStatus) => {
  if (item.status === status || updatingId.value === item.id) return
  updatingId.value = item.id
  try {
    const updated = await $fetch<{ status: DocumentStatus }>(`/api/admin/documents/${item.id}`, {
      method: 'PATCH',
      body: { status },
    })
    item.status = updated.status
    toast.success(`Status ${item.number} diperbarui menjadi ${DOCUMENT_STATUS_LABELS[updated.status]}.`)
    await refresh()
  } catch (err) {
    if (isUnauthorizedError(err)) {
      await navigateTo('/admin/login')
      return
    }
    toast.error(getApiErrorMessage(err, 'Gagal memperbarui status dokumen.'))
    await refresh()
  } finally {
    updatingId.value = null
  }
}

const onStatusChange = (item: DocumentSummary, event: Event) => {
  const value = (event.target as HTMLSelectElement).value as DocumentStatus
  updateStatus(item, value)
}

const whatsappLink = (item: DocumentSummary) => {
  if (!item.customerPhone) return ''
  const message = buildDocumentWhatsappMessage(
    {
      type: item.type,
      number: item.number,
      docDate: item.docDate,
      subject: item.subject,
      customerName: item.customerName,
      customerAttn: item.customerAttn,
      total: item.total,
      status: item.status,
      paidAmount: item.paidAmount,
    },
    companyName.value,
  )
  return buildWhatsappLink(item.customerPhone, message)
}

/* Konversi penawaran -> invoice */
const convertTarget = ref<DocumentSummary | null>(null)
const converting = ref(false)

const cancelConvert = () => {
  if (converting.value) return
  convertTarget.value = null
}

const confirmConvert = async () => {
  if (!convertTarget.value || converting.value) return
  converting.value = true
  try {
    const invoice = await $fetch<{ id: number; number: string }>(
      `/api/admin/documents/${convertTarget.value.id}/convert`,
      { method: 'POST' },
    )
    toast.success(`Invoice ${invoice.number} berhasil dibuat dari penawaran ${convertTarget.value.number}.`)
    convertTarget.value = null
    await navigateTo(`/admin/invoice/${invoice.id}`)
  } catch (err) {
    if (isUnauthorizedError(err)) {
      await navigateTo('/admin/login')
      return
    }
    toast.error(getApiErrorMessage(err, 'Gagal mengonversi penawaran menjadi invoice.'))
    convertTarget.value = null
    await refresh()
  } finally {
    converting.value = false
  }
}

/* Hapus */
const deleteTarget = ref<DocumentSummary | null>(null)
const deleting = ref(false)

const cancelDelete = () => {
  if (deleting.value) return
  deleteTarget.value = null
}

const confirmDelete = async () => {
  if (!deleteTarget.value || deleting.value) return
  deleting.value = true
  try {
    await $fetch(`/api/admin/documents/${deleteTarget.value.id}`, { method: 'DELETE' })
    toast.success(`${config.value.label} ${deleteTarget.value.number} berhasil dihapus.`)
    deleteTarget.value = null
    await refresh()
  } catch (err) {
    if (isUnauthorizedError(err)) {
      await navigateTo('/admin/login')
      return
    }
    toast.error(getApiErrorMessage(err, 'Gagal menghapus dokumen.'))
  } finally {
    deleting.value = false
  }
}
</script>

<template>
  <div>
    <AdminPageHeader :eyebrow="config.eyebrow" :title="config.title" :description="config.description">
      <template #actions>
        <NuxtLink v-if="isInvoice" to="/admin/invoice/laporan" class="admin-btn admin-btn--soft">
          <FileBarChart2 class="h-4 w-4" :stroke-width="2.2" />
          <span>Laporan PDF</span>
        </NuxtLink>
        <button type="button" class="admin-btn admin-btn--soft" :disabled="pending" @click="refresh()">
          <RefreshCw class="h-4 w-4" :class="pending ? 'animate-spin' : ''" :stroke-width="2.2" />
          <span>Muat ulang</span>
        </button>
        <NuxtLink :to="`${config.basePath}/baru`" class="admin-btn admin-btn--brand">
          <Plus class="h-4 w-4" :stroke-width="2.4" />
          <span>{{ config.createLabel }}</span>
        </NuxtLink>
      </template>
    </AdminPageHeader>

    <!-- Ringkasan -->
    <div class="mb-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <div v-for="tile in summary" :key="tile.label" class="admin-card p-4 sm:p-5">
        <p class="text-[10px] font-extrabold uppercase tracking-[0.16em] text-ink-mute">{{ tile.label }}</p>
        <p class="mt-2 truncate font-display text-[22px] font-extrabold leading-none tracking-[-0.035em] text-ink">
          {{ tile.value }}
        </p>
        <p class="mt-1.5 text-[11.5px] text-ink-soft">{{ tile.hint }}</p>
      </div>
    </div>

    <div v-if="error && !data" class="admin-card flex flex-col items-start gap-3 p-6 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <p class="text-sm font-extrabold text-ink">Gagal memuat daftar {{ config.label.toLowerCase() }}.</p>
        <p class="mt-1 text-[13px] text-ink-soft">{{ getApiErrorMessage(error, 'Periksa koneksi database lalu coba lagi.') }}</p>
      </div>
      <button type="button" class="admin-btn admin-btn--soft admin-btn--sm" @click="refresh()">Coba lagi</button>
    </div>

    <template v-else>
      <!-- Filter & pencarian -->
      <div class="mb-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div class="flex flex-wrap items-center gap-2">
          <button
            v-for="tab in filterTabs"
            :key="tab.value"
            type="button"
            class="inline-flex h-10 items-center gap-2 rounded-full px-4 text-[12.5px] font-extrabold transition-all duration-200"
            :class="
              filter === tab.value
                ? 'bg-ink text-white shadow-[0_14px_28px_-16px_rgba(15,31,22,0.8)]'
                : 'border border-black/[0.07] bg-white text-ink-soft hover:border-brand/30 hover:text-ink'
            "
            @click="filter = tab.value"
          >
            <span>{{ tab.label }}</span>
            <span
              class="inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[10.5px] font-extrabold"
              :class="filter === tab.value ? 'bg-brand text-white' : 'bg-[#e9f1ea] text-ink-soft'"
            >
              {{ tab.count }}
            </span>
          </button>
        </div>
        <label class="relative block w-full lg:w-72">
          <Search class="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-mute" :stroke-width="2.2" />
          <input
            v-model="search"
            type="search"
            class="admin-input !h-10 !rounded-full !pl-10 text-[13px]"
            :placeholder="`Cari nomor atau pelanggan...`"
            aria-label="Cari dokumen"
          />
        </label>
      </div>

      <!-- Skeleton -->
      <div v-if="pending && !data" class="grid gap-4">
        <div v-for="n in 3" :key="n" class="admin-card h-40 animate-pulse bg-white/70" />
      </div>

      <!-- Kosong -->
      <div v-else-if="!filtered.length" class="admin-card flex flex-col items-center px-6 py-14 text-center">
        <span class="flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-soft text-brand">
          <component :is="isInvoice ? ReceiptText : FileText" class="h-6 w-6" :stroke-width="2" />
        </span>
        <h2 class="mt-4 font-display text-[19px] font-extrabold tracking-[-0.03em] text-ink">
          {{
            documents.length
              ? 'Tidak ada dokumen yang cocok'
              : isInvoice
                ? 'Belum ada invoice'
                : 'Belum ada surat penawaran'
          }}
        </h2>
        <p class="mt-1.5 max-w-sm text-[13px] leading-relaxed text-ink-soft">
          {{
            documents.length
              ? 'Coba ubah filter status atau kata kunci pencarian.'
              : isInvoice
                ? 'Buat invoice pertama untuk pelanggan, atau konversi dari surat penawaran yang sudah disetujui.'
                : 'Buat surat penawaran pertama. Setelah disetujui pelanggan, penawaran bisa dikonversi menjadi invoice.'
          }}
        </p>
        <NuxtLink v-if="!documents.length" :to="`${config.basePath}/baru`" class="admin-btn admin-btn--brand mt-5">
          <FilePlus2 class="h-4 w-4" :stroke-width="2.2" />
          <span>{{ config.createLabel }}</span>
        </NuxtLink>
      </div>

      <!-- Daftar dokumen -->
      <div v-else class="grid gap-4">
        <article v-for="item in filtered" :key="item.id" class="admin-card overflow-hidden">
          <div class="flex flex-col gap-4 p-5 sm:p-6">
            <div class="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div class="flex min-w-0 items-start gap-4">
                <span
                  class="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl"
                  :class="isInvoice ? 'bg-ink text-brand' : 'bg-brand-soft text-brand'"
                >
                  <component :is="isInvoice ? ReceiptText : FileText" class="h-[22px] w-[22px]" :stroke-width="2" />
                </span>
                <div class="min-w-0">
                  <div class="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <h2 class="font-display text-[17px] font-extrabold tracking-[-0.025em] text-ink">
                      {{ item.number }}
                    </h2>
                    <span class="admin-badge" :class="statusClass[item.status] || 'bg-cream text-ink-soft'">
                      {{ statusLabel[item.status] || item.status }}
                    </span>
                    <NuxtLink
                      v-if="item.convertedInvoiceId"
                      :to="`/admin/invoice/${item.convertedInvoiceId}`"
                      class="admin-badge bg-[#e8f3e6] text-[#3f6b3a] transition hover:bg-[#d9ecd6]"
                      title="Lihat invoice hasil konversi"
                    >
                      Invoice: {{ item.convertedInvoiceNumber || `#${item.convertedInvoiceId}` }}
                    </NuxtLink>
                    <NuxtLink
                      v-if="item.sourceQuotationId"
                      :to="`/admin/penawaran/${item.sourceQuotationId}`"
                      class="admin-badge bg-[#eef2fb] text-[#3f5aa6] transition hover:bg-[#e0e8fa]"
                      title="Lihat penawaran asal"
                    >
                      Dari penawaran: {{ item.sourceQuotationNumber || `#${item.sourceQuotationId}` }}
                    </NuxtLink>
                  </div>
                  <p class="mt-1.5 truncate text-[14px] font-bold text-ink">
                    {{ item.customerName }}
                    <span v-if="item.customerAttn" class="font-medium text-ink-mute"> · {{ item.customerAttn }}</span>
                  </p>
                  <p class="mt-1 text-[12px] font-medium text-ink-mute">
                    {{ formatDateId(item.docDate) }} · {{ item.itemCount }} item
                    <template v-if="!isInvoice && item.subject"> · {{ item.subject }}</template>
                  </p>
                  <div class="mt-2 flex flex-wrap items-baseline gap-x-4 gap-y-1">
                    <p class="font-display text-[19px] font-extrabold tracking-[-0.03em] text-ink">
                      {{ formatRupiah(item.total) }}
                    </p>
                    <p
                      v-if="isInvoice && item.status === 'sebagian'"
                      class="text-[12px] font-bold text-[#9a5b00]"
                    >
                      Dibayar {{ formatRupiah(item.paidAmount) }} · Sisa
                      {{ formatRupiah(Math.max(item.total - item.paidAmount, 0)) }}
                    </p>
                    <p v-else-if="isInvoice && item.status === 'lunas'" class="text-[12px] font-bold text-[#3f6b3a]">
                      Lunas penuh
                    </p>
                  </div>
                </div>
              </div>

              <div class="flex shrink-0 items-center gap-2 sm:pt-1">
                <select
                  class="admin-input !h-9 !w-auto !rounded-full !py-0 !pl-3.5 !pr-8 !text-[12px] !font-extrabold"
                  :value="item.status"
                  :disabled="updatingId === item.id"
                  :aria-label="`Ubah status ${item.number}`"
                  @change="onStatusChange(item, $event)"
                >
                  <option v-for="option in statusOptions" :key="option.value" :value="option.value">
                    {{ option.label }}
                  </option>
                </select>
              </div>
            </div>

            <div class="flex flex-wrap items-center gap-2 border-t border-black/[0.06] pt-4">
              <NuxtLink :to="`${config.basePath}/${item.id}`" class="admin-btn admin-btn--soft admin-btn--sm">
                <Pencil class="h-3.5 w-3.5" :stroke-width="2.3" />
                <span>Edit</span>
              </NuxtLink>
              <a
                :href="`/admin/cetak/${item.id}?auto=1`"
                target="_blank"
                rel="noopener noreferrer"
                class="admin-btn admin-btn--ink admin-btn--sm"
              >
                <Printer class="h-3.5 w-3.5 text-brand" :stroke-width="2.3" />
                <span>Cetak / PDF</span>
              </a>
              <a
                v-if="whatsappLink(item)"
                :href="whatsappLink(item)"
                target="_blank"
                rel="noopener noreferrer"
                class="admin-btn admin-btn--soft admin-btn--sm"
              >
                <MessageCircle class="h-3.5 w-3.5 text-[#1f8a3d]" :stroke-width="2.3" />
                <span>Kirim via WhatsApp</span>
              </a>
              <span
                v-else
                class="admin-btn admin-btn--soft admin-btn--sm cursor-not-allowed opacity-50"
                title="Nomor WhatsApp pelanggan belum diisi. Lengkapi lewat tombol Edit."
              >
                <MessageCircle class="h-3.5 w-3.5" :stroke-width="2.3" />
                <span>WhatsApp</span>
              </span>

              <template v-if="!isInvoice">
                <button
                  v-if="!item.convertedInvoiceId"
                  type="button"
                  class="admin-btn admin-btn--brand admin-btn--sm"
                  @click="convertTarget = item"
                >
                  <ArrowRight class="h-3.5 w-3.5" :stroke-width="2.4" />
                  <span>Konversi ke Invoice</span>
                </button>
                <NuxtLink
                  v-else-if="item.convertedInvoiceId"
                  :to="`/admin/invoice/${item.convertedInvoiceId}`"
                  class="admin-btn admin-btn--brand admin-btn--sm"
                >
                  <ReceiptText class="h-3.5 w-3.5" :stroke-width="2.3" />
                  <span>Lihat Invoice</span>
                </NuxtLink>
              </template>

              <button
                type="button"
                class="admin-btn admin-btn--danger admin-btn--sm sm:ml-auto"
                @click="deleteTarget = item"
              >
                <Trash2 class="h-3.5 w-3.5" :stroke-width="2.3" />
                <span>Hapus</span>
              </button>
            </div>
          </div>
        </article>
      </div>
    </template>

    <AdminConfirm
      :open="!!convertTarget"
      title="Konversi menjadi invoice?"
      :message="`Penawaran ${convertTarget?.number || ''} akan diubah menjadi invoice baru dengan pelanggan, item, diskon, dan PPN yang sama. Nomor invoice dibuat otomatis dan status penawaran menjadi Disetujui.`"
      confirm-label="Konversi ke Invoice"
      :loading="converting"
      @cancel="cancelConvert"
      @confirm="confirmConvert"
    />

    <AdminConfirm
      :open="!!deleteTarget"
      title="Hapus dokumen?"
      :message="`${config.label} ${deleteTarget?.number || ''} akan dihapus permanen dari database. Tindakan ini tidak bisa dibatalkan.`"
      :loading="deleting"
      @cancel="cancelDelete"
      @confirm="confirmDelete"
    />
  </div>
</template>
