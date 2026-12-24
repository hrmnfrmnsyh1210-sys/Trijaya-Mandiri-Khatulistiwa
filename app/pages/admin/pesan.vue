<script setup lang="ts">
import { MessageSquareText, Phone, RefreshCw, Trash2 } from 'lucide-vue-next'
import type { InquiryStatus } from '#shared/content'

useHead({ title: 'Pesan Masuk · Admin Trijaya Mandiri' })
definePageMeta({ layout: 'admin', middleware: 'auth' })

interface Inquiry {
  id: number
  name: string
  phone: string
  origin: string
  destination: string
  service: string
  message: string
  status: InquiryStatus
  createdAt: string
}

const toast = useAdminToast()
const { data, pending, error, refresh } = await useFetch<Inquiry[]>('/api/admin/inquiries')

const filter = ref<'semua' | InquiryStatus>('semua')

const inquiries = computed(() => data.value ?? [])

const counts = computed(() => ({
  semua: inquiries.value.length,
  baru: inquiries.value.filter((item) => item.status === 'baru').length,
  diproses: inquiries.value.filter((item) => item.status === 'diproses').length,
  selesai: inquiries.value.filter((item) => item.status === 'selesai').length,
}))

const filterTabs = computed(() => [
  { value: 'semua' as const, label: 'Semua', count: counts.value.semua },
  { value: 'baru' as const, label: 'Baru', count: counts.value.baru },
  { value: 'diproses' as const, label: 'Diproses', count: counts.value.diproses },
  { value: 'selesai' as const, label: 'Selesai', count: counts.value.selesai },
])

const filtered = computed(() =>
  filter.value === 'semua'
    ? inquiries.value
    : inquiries.value.filter((item) => item.status === filter.value),
)

const statusOptions: { value: InquiryStatus; label: string }[] = [
  { value: 'baru', label: 'Baru' },
  { value: 'diproses', label: 'Diproses' },
  { value: 'selesai', label: 'Selesai' },
]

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

const updatingId = ref<number | null>(null)
const deleteTarget = ref<Inquiry | null>(null)
const deleting = ref(false)

const updateStatus = async (item: Inquiry, status: InquiryStatus) => {
  if (item.status === status || updatingId.value === item.id) return
  updatingId.value = item.id
  try {
    const updated = await $fetch<Inquiry>(`/api/admin/inquiries/${item.id}`, {
      method: 'PATCH',
      body: { status },
    })
    item.status = updated.status
    toast.success(`Status dari ${item.name} diperbarui menjadi ${statusLabel[status]}.`)
  } catch (err) {
    if (isUnauthorizedError(err)) {
      await navigateTo('/admin/login')
      return
    }
    toast.error(getApiErrorMessage(err, 'Gagal memperbarui status pesan.'))
    await refresh()
  } finally {
    updatingId.value = null
  }
}

const onStatusChange = (item: Inquiry, event: Event) => {
  const value = (event.target as HTMLSelectElement).value as InquiryStatus
  updateStatus(item, value)
}

const cancelDelete = () => {
  if (deleting.value) return
  deleteTarget.value = null
}

const confirmDelete = async () => {
  if (!deleteTarget.value || deleting.value) return
  deleting.value = true
  try {
    await $fetch(`/api/admin/inquiries/${deleteTarget.value.id}`, { method: 'DELETE' })
    deleteTarget.value = null
    toast.success('Pesan berhasil dihapus.')
    await refresh()
  } catch (err) {
    if (isUnauthorizedError(err)) {
      await navigateTo('/admin/login')
      return
    }
    toast.error(getApiErrorMessage(err, 'Gagal menghapus pesan.'))
  } finally {
    deleting.value = false
  }
}

const replyLink = (item: Inquiry) => {
  const text = `Halo ${item.name}, terima kasih telah menghubungi PT Trijaya Mandiri Khatulistiwa. Kami sudah menerima permintaan penawaran Anda${item.origin || item.destination ? ` (${item.origin || '—'} → ${item.destination || '—'})` : ''} dan siap membantu.`
  return `https://wa.me/${formatPhoneForWa(item.phone)}?text=${encodeURIComponent(text)}`
}
</script>

<template>
  <div>
    <AdminPageHeader
      eyebrow="Interaksi"
      title="Pesan Masuk"
      description="Permintaan penawaran yang dikirim pengunjung melalui formulir di bagian kontak situs. Tindak lanjuti lewat WhatsApp."
    >
      <template #actions>
        <button type="button" class="admin-btn admin-btn--soft" :disabled="pending" @click="refresh()">
          <RefreshCw class="h-4 w-4" :class="pending ? 'animate-spin' : ''" :stroke-width="2.2" />
          <span>Muat ulang</span>
        </button>
      </template>
    </AdminPageHeader>

    <div v-if="error && !data" class="admin-card flex flex-col items-start gap-3 p-6 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <p class="text-sm font-extrabold text-ink">Gagal memuat pesan masuk.</p>
        <p class="mt-1 text-[13px] text-ink-soft">{{ getApiErrorMessage(error, 'Periksa koneksi database lalu coba lagi.') }}</p>
      </div>
      <button type="button" class="admin-btn admin-btn--soft admin-btn--sm" @click="refresh()">Coba lagi</button>
    </div>

    <template v-else>
      <!-- Filter -->
      <div class="mb-5 flex flex-wrap items-center gap-2">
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

      <!-- Skeleton -->
      <div v-if="pending && !data" class="grid gap-4">
        <div v-for="n in 3" :key="n" class="admin-card h-44 animate-pulse bg-white/70" />
      </div>

      <!-- Kosong -->
      <div v-else-if="!filtered.length" class="admin-card flex flex-col items-center px-6 py-14 text-center">
        <span class="flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-soft text-brand">
          <MessageSquareText class="h-6 w-6" :stroke-width="2" />
        </span>
        <h2 class="mt-4 font-display text-[19px] font-extrabold tracking-[-0.03em] text-ink">
          {{ inquiries.length ? 'Tidak ada pesan dengan status ini' : 'Belum ada pesan masuk' }}
        </h2>
        <p class="mt-1.5 max-w-sm text-[13px] leading-relaxed text-ink-soft">
          {{
            inquiries.length
              ? 'Pilih filter lain untuk melihat pesan dengan status berbeda.'
              : 'Permintaan penawaran yang dikirim pengunjung lewat formulir kontak akan muncul di sini.'
          }}
        </p>
      </div>

      <!-- Daftar pesan -->
      <div v-else class="grid gap-4">
        <article v-for="item in filtered" :key="item.id" class="admin-card overflow-hidden">
          <div class="flex flex-col gap-4 p-5 sm:p-6">
            <div class="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div class="flex items-start gap-3.5">
                <span class="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand-soft text-[15px] font-extrabold text-brand-dark">
                  {{ (item.name || '?').trim().charAt(0).toUpperCase() }}
                </span>
                <div>
                  <div class="flex flex-wrap items-center gap-2">
                    <h2 class="font-display text-[18px] font-extrabold tracking-[-0.03em] text-ink">
                      {{ item.name }}
                    </h2>
                    <span class="admin-badge" :class="statusClass[item.status] || 'bg-cream text-ink-soft'">
                      {{ statusLabel[item.status] || item.status }}
                    </span>
                  </div>
                  <p class="mt-1 text-[12px] font-medium text-ink-mute">{{ formatDateTime(item.createdAt) }}</p>
                </div>
              </div>

              <div class="flex shrink-0 items-center gap-2">
                <select
                  class="admin-input !h-9 !w-auto !rounded-full !py-0 !pl-3.5 !pr-8 !text-[12px] !font-extrabold"
                  :value="item.status"
                  :disabled="updatingId === item.id"
                  aria-label="Ubah status pesan"
                  @change="onStatusChange(item, $event)"
                >
                  <option v-for="option in statusOptions" :key="option.value" :value="option.value">
                    {{ option.label }}
                  </option>
                </select>
                <button
                  type="button"
                  class="flex h-9 w-9 items-center justify-center rounded-full bg-[#fef2f2] text-red-600 transition hover:bg-red-600 hover:text-white"
                  aria-label="Hapus pesan"
                  title="Hapus pesan"
                  @click="deleteTarget = item"
                >
                  <Trash2 class="h-4 w-4" :stroke-width="2.2" />
                </button>
              </div>
            </div>

            <div class="grid gap-3 rounded-2xl bg-[#f7faf7] p-4 text-[13px] sm:grid-cols-2">
              <div>
                <p class="text-[10px] font-extrabold uppercase tracking-[0.16em] text-ink-mute">WhatsApp</p>
                <p class="mt-1 font-bold text-ink">{{ item.phone }}</p>
              </div>
              <div>
                <p class="text-[10px] font-extrabold uppercase tracking-[0.16em] text-ink-mute">Rute</p>
                <p class="mt-1 font-bold text-ink">
                  {{ item.origin || 'Belum diisi' }} <span class="text-ink-mute">→</span> {{ item.destination || 'Belum diisi' }}
                </p>
              </div>
              <div v-if="item.service" class="sm:col-span-2">
                <p class="text-[10px] font-extrabold uppercase tracking-[0.16em] text-ink-mute">Layanan</p>
                <p class="mt-1 font-bold text-ink">{{ item.service }}</p>
              </div>
            </div>

            <p v-if="item.message" class="whitespace-pre-line text-[13.5px] leading-relaxed text-ink-soft">
              {{ item.message }}
            </p>

            <div class="flex flex-wrap items-center gap-2">
              <a
                :href="replyLink(item)"
                target="_blank"
                rel="noopener noreferrer"
                class="admin-btn admin-btn--brand admin-btn--sm"
              >
                <Phone class="h-3.5 w-3.5" :stroke-width="2.4" />
                <span>Balas via WhatsApp</span>
              </a>
              <a
                :href="`https://wa.me/${formatPhoneForWa(item.phone)}`"
                target="_blank"
                rel="noopener noreferrer"
                class="admin-btn admin-btn--soft admin-btn--sm"
              >
                <span>Buka chat</span>
              </a>
            </div>
          </div>
        </article>
      </div>
    </template>

    <AdminConfirm
      :open="!!deleteTarget"
      title="Hapus pesan?"
      :message="`Pesan dari “${deleteTarget?.name || ''}” akan dihapus permanen dari database.`"
      :loading="deleting"
      @cancel="cancelDelete"
      @confirm="confirmDelete"
    />
  </div>
</template>
