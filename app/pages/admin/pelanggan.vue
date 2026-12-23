<script setup lang="ts">
import {
  FileText,
  Mail,
  MapPin,
  MessageCircle,
  Pencil,
  Phone,
  Plus,
  ReceiptText,
  RefreshCw,
  Search,
  Trash2,
  Users,
} from 'lucide-vue-next'
import type { CustomerRecord } from '#shared/documents'

useHead({ title: 'Pelanggan · Admin Trijaya Mandiri' })
definePageMeta({ layout: 'admin', middleware: 'auth' })

const toast = useAdminToast()

const { data, pending, error, refresh } = await useFetch<CustomerRecord[]>('/api/admin/customers', {
  key: 'admin-customers-page',
})

const customers = computed(() => data.value ?? [])
const search = ref('')
const filtered = computed(() => {
  const term = search.value.trim().toLowerCase()
  if (!term) return customers.value
  return customers.value.filter((c) =>
    [c.name, c.contactName, c.phone, c.email, c.address]
      .filter(Boolean)
      .some((v) => String(v).toLowerCase().includes(term)),
  )
})

interface CustomerForm {
  name: string
  contactName: string
  phone: string
  email: string
  address: string
  notes: string
}

const emptyForm = (): CustomerForm => ({ name: '', contactName: '', phone: '', email: '', address: '', notes: '' })
const form = reactive<CustomerForm>(emptyForm())
const editingId = ref<number | null>(null)
const modalOpen = ref(false)
const saving = ref(false)
const formError = ref('')

const openCreate = () => {
  editingId.value = null
  Object.assign(form, emptyForm())
  formError.value = ''
  modalOpen.value = true
}

const openEdit = (c: CustomerRecord) => {
  editingId.value = c.id
  Object.assign(form, {
    name: c.name,
    contactName: c.contactName,
    phone: c.phone,
    email: c.email,
    address: c.address,
    notes: c.notes,
  })
  formError.value = ''
  modalOpen.value = true
}

const closeModal = () => {
  if (saving.value) return
  modalOpen.value = false
}

const save = async () => {
  if (saving.value) return
  saving.value = true
  formError.value = ''
  try {
    if (editingId.value) {
      await $fetch(`/api/admin/customers/${editingId.value}`, { method: 'PUT', body: { ...form } })
      toast.success('Data pelanggan berhasil diperbarui.')
    } else {
      await $fetch('/api/admin/customers', { method: 'POST', body: { ...form } })
      toast.success('Pelanggan baru berhasil disimpan.')
    }
    modalOpen.value = false
    await refresh()
  } catch (err) {
    if (isUnauthorizedError(err)) {
      await navigateTo('/admin/login')
      return
    }
    formError.value = getApiErrorMessage(err, 'Gagal menyimpan pelanggan.')
  } finally {
    saving.value = false
  }
}

const deleteTarget = ref<CustomerRecord | null>(null)
const deleting = ref(false)

const confirmDelete = async () => {
  if (!deleteTarget.value || deleting.value) return
  deleting.value = true
  try {
    await $fetch(`/api/admin/customers/${deleteTarget.value.id}`, { method: 'DELETE' })
    toast.success(`Pelanggan ${deleteTarget.value.name} berhasil dihapus.`)
    deleteTarget.value = null
    await refresh()
  } catch (err) {
    if (isUnauthorizedError(err)) {
      await navigateTo('/admin/login')
      return
    }
    toast.error(getApiErrorMessage(err, 'Gagal menghapus pelanggan.'))
  } finally {
    deleting.value = false
  }
}

const waLink = (phone: string) => {
  const digits = phone.replace(/\D/g, '')
  if (!digits) return ''
  return `https://wa.me/${digits.startsWith('0') ? `62${digits.slice(1)}` : digits}`
}
</script>

<template>
  <div>
    <AdminPageHeader
      eyebrow="Dokumen & Pelanggan"
      title="Data Pelanggan"
      description="Daftar pelanggan tersimpan. Data ini otomatis terisi saat membuat penawaran atau invoice, dan pelanggan baru dari dokumen juga tersimpan di sini."
    >
      <template #actions>
        <button type="button" class="admin-btn admin-btn--soft" :disabled="pending" @click="refresh()">
          <RefreshCw class="h-4 w-4" :class="pending ? 'animate-spin' : ''" :stroke-width="2.2" />
          <span>Muat ulang</span>
        </button>
        <button type="button" class="admin-btn admin-btn--brand" @click="openCreate">
          <Plus class="h-4 w-4" :stroke-width="2.4" />
          <span>Tambah Pelanggan</span>
        </button>
      </template>
    </AdminPageHeader>

    <div v-if="error && !data" class="admin-card flex flex-col items-start gap-3 p-6 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <p class="text-sm font-extrabold text-ink">Gagal memuat daftar pelanggan.</p>
        <p class="mt-1 text-[13px] text-ink-soft">{{ getApiErrorMessage(error, 'Periksa koneksi database lalu coba lagi.') }}</p>
      </div>
      <button type="button" class="admin-btn admin-btn--soft admin-btn--sm" @click="refresh()">Coba lagi</button>
    </div>

    <template v-else>
      <div class="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p class="text-[13px] font-bold text-ink-soft">
          {{ customers.length }} pelanggan tersimpan
        </p>
        <label class="relative block w-full sm:w-72">
          <Search class="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-mute" :stroke-width="2.2" />
          <input
            v-model="search"
            type="search"
            class="admin-input !h-10 !rounded-full !pl-10 text-[13px]"
            placeholder="Cari nama, telepon, email..."
            aria-label="Cari pelanggan"
          />
        </label>
      </div>

      <div v-if="pending && !data" class="grid gap-4">
        <div v-for="n in 3" :key="n" class="admin-card h-32 animate-pulse bg-white/70" />
      </div>

      <div v-else-if="!filtered.length" class="admin-card flex flex-col items-center px-6 py-14 text-center">
        <span class="flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-soft text-brand">
          <Users class="h-6 w-6" :stroke-width="2" />
        </span>
        <h2 class="mt-4 font-display text-[19px] font-extrabold tracking-[-0.03em] text-ink">
          {{ customers.length ? 'Tidak ada pelanggan yang cocok' : 'Belum ada pelanggan' }}
        </h2>
        <p class="mt-1.5 max-w-sm text-[13px] leading-relaxed text-ink-soft">
          {{ customers.length ? 'Coba ubah kata kunci pencarian.' : 'Tambah pelanggan pertama, atau buat penawaran/invoice — pelanggan akan otomatis tersimpan.' }}
        </p>
        <button v-if="!customers.length" type="button" class="admin-btn admin-btn--brand mt-5" @click="openCreate">
          <Plus class="h-4 w-4" :stroke-width="2.2" />
          <span>Tambah Pelanggan</span>
        </button>
      </div>

      <div v-else class="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        <article v-for="c in filtered" :key="c.id" class="admin-card flex flex-col p-5">
          <div class="flex items-start gap-3">
            <span class="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-brand-soft font-display text-[15px] font-extrabold text-brand-dark">
              {{ c.name.slice(0, 2).toUpperCase() }}
            </span>
            <div class="min-w-0">
              <h2 class="truncate font-display text-[16px] font-extrabold tracking-[-0.02em] text-ink">{{ c.name }}</h2>
              <p v-if="c.contactName" class="text-[12.5px] font-semibold text-ink-soft">{{ c.contactName }}</p>
            </div>
          </div>
          <ul class="mt-4 space-y-1.5 text-[12.5px] font-medium text-ink-soft">
            <li v-if="c.phone" class="flex items-center gap-2">
              <Phone class="h-3.5 w-3.5 shrink-0 text-ink-mute" :stroke-width="2.2" /> {{ c.phone }}
            </li>
            <li v-if="c.email" class="flex items-center gap-2">
              <Mail class="h-3.5 w-3.5 shrink-0 text-ink-mute" :stroke-width="2.2" /> {{ c.email }}
            </li>
            <li v-if="c.address" class="flex items-start gap-2">
              <MapPin class="mt-0.5 h-3.5 w-3.5 shrink-0 text-ink-mute" :stroke-width="2.2" />
              <span class="line-clamp-2">{{ c.address }}</span>
            </li>
          </ul>
          <p v-if="c.notes" class="mt-3 line-clamp-2 rounded-xl bg-cream px-3 py-2 text-[12px] text-ink-soft">{{ c.notes }}</p>

          <div class="mt-auto flex flex-wrap items-center gap-2 border-t border-black/[0.06] pt-4 [margin-top:auto]">
            <div class="flex flex-wrap items-center gap-2 pt-0">
              <NuxtLink :to="`/admin/penawaran/baru?customer=${c.id}`" class="admin-btn admin-btn--soft admin-btn--sm">
                <FileText class="h-3.5 w-3.5" :stroke-width="2.3" /> Penawaran
              </NuxtLink>
              <NuxtLink :to="`/admin/invoice/baru?customer=${c.id}`" class="admin-btn admin-btn--soft admin-btn--sm">
                <ReceiptText class="h-3.5 w-3.5" :stroke-width="2.3" /> Invoice
              </NuxtLink>
              <a
                v-if="waLink(c.phone)"
                :href="waLink(c.phone)"
                target="_blank"
                rel="noopener noreferrer"
                class="admin-btn admin-btn--soft admin-btn--sm"
                title="Chat WhatsApp"
              >
                <MessageCircle class="h-3.5 w-3.5 text-[#1f8a3d]" :stroke-width="2.3" />
              </a>
            </div>
            <div class="ml-auto flex items-center gap-2">
              <button type="button" class="admin-btn admin-btn--soft admin-btn--sm" @click="openEdit(c)">
                <Pencil class="h-3.5 w-3.5" :stroke-width="2.3" /> Edit
              </button>
              <button type="button" class="admin-btn admin-btn--danger admin-btn--sm" @click="deleteTarget = c">
                <Trash2 class="h-3.5 w-3.5" :stroke-width="2.3" /> Hapus
              </button>
            </div>
          </div>
        </article>
      </div>
    </template>

    <AdminModal
      :open="modalOpen"
      :title="editingId ? 'Edit Pelanggan' : 'Tambah Pelanggan'"
      description="Data ini dipakai otomatis saat membuat penawaran dan invoice."
      size="lg"
      @close="closeModal"
    >
      <form id="customer-form" class="space-y-4" @submit.prevent="save">
        <div class="grid gap-4 sm:grid-cols-2">
          <div>
            <label for="cust-name" class="admin-label">Nama perusahaan / pelanggan *</label>
            <input id="cust-name" v-model="form.name" type="text" class="admin-input" maxlength="190" required :disabled="saving" placeholder="PT Contoh Sejahtera" />
          </div>
          <div>
            <label for="cust-contact" class="admin-label">Nama kontak / penerima</label>
            <input id="cust-contact" v-model="form.contactName" type="text" class="admin-input" maxlength="120" :disabled="saving" placeholder="Pimpinan / Bapak ..." />
          </div>
          <div>
            <label for="cust-phone" class="admin-label">Nomor WhatsApp / telepon</label>
            <input id="cust-phone" v-model="form.phone" type="tel" class="admin-input" maxlength="40" :disabled="saving" placeholder="0812xxxxxxxx" />
          </div>
          <div>
            <label for="cust-email" class="admin-label">Email</label>
            <input id="cust-email" v-model="form.email" type="text" class="admin-input" maxlength="190" :disabled="saving" placeholder="email@pelanggan.co.id" />
          </div>
        </div>
        <div>
          <label for="cust-address" class="admin-label">Alamat</label>
          <textarea id="cust-address" v-model="form.address" rows="2" class="admin-input resize-y" maxlength="500" :disabled="saving" />
        </div>
        <div>
          <label for="cust-notes" class="admin-label">Catatan</label>
          <textarea id="cust-notes" v-model="form.notes" rows="2" class="admin-input resize-y" maxlength="1000" :disabled="saving" />
        </div>
        <p v-if="formError" class="rounded-2xl border border-red-100 bg-red-50 px-4 py-3 text-[13px] font-semibold text-red-700" role="alert">{{ formError }}</p>
      </form>
      <template #footer>
        <button type="button" class="admin-btn admin-btn--soft" :disabled="saving" @click="closeModal">Batal</button>
        <button type="submit" form="customer-form" class="admin-btn admin-btn--brand" :disabled="saving">
          {{ saving ? 'Menyimpan...' : editingId ? 'Simpan Perubahan' : 'Simpan Pelanggan' }}
        </button>
      </template>
    </AdminModal>

    <AdminConfirm
      :open="!!deleteTarget"
      title="Hapus pelanggan?"
      :message="`Pelanggan ${deleteTarget?.name || ''} akan dihapus dari daftar tersimpan. Dokumen lama tetap menyimpan salinan data penerima.`"
      :loading="deleting"
      @cancel="deleteTarget = null"
      @confirm="confirmDelete"
    />
  </div>
</template>
