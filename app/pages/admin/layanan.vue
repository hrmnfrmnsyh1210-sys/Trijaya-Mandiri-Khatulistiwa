<script setup lang="ts">
import { Layers, Pencil, Plus, Trash2 } from 'lucide-vue-next'
import type { ServiceContent, ServiceIconName } from '#shared/content'

useHead({ title: 'Layanan · Admin Trijaya Mandiri' })
definePageMeta({ layout: 'admin', middleware: 'auth' })

interface ServiceForm {
  number: string
  title: string
  tag: string
  description: string
  icon: ServiceIconName
  featured: boolean
  sortOrder: number
  isActive: boolean
}

const {
  items,
  pending,
  loadError,
  load,
  modalOpen,
  editingId,
  form,
  saving,
  formError,
  openCreate,
  openEdit,
  closeModal,
  save,
  deleteTarget,
  deleting,
  askDelete,
  cancelDelete,
  confirmDelete,
} = useAdminCollection<ServiceContent, ServiceForm>(
  '/api/admin/services',
  () => ({
    number: '01',
    title: '',
    tag: '',
    description: '',
    icon: 'truck',
    featured: false,
    sortOrder: 10,
    isActive: true,
  }),
  (item) => ({
    number: item.number,
    title: item.title,
    tag: item.tag,
    description: item.description,
    icon: item.icon,
    featured: item.featured,
    sortOrder: item.sortOrder,
    isActive: item.isActive,
  }),
)

const startCreate = () => {
  openCreate()
  form.value.number = String(items.value.length + 1).padStart(2, '0')
  form.value.sortOrder = items.value.length
    ? Math.max(...items.value.map((item) => item.sortOrder)) + 1
    : 1
}
</script>

<template>
  <div>
    <AdminPageHeader
      eyebrow="Konten Situs"
      title="Kelola Layanan"
      description="Atur kartu layanan yang tampil di bagian “Layanan Kami” pada halaman beranda. Layanan nonaktif tidak ditampilkan di situs."
    >
      <template #actions>
        <button type="button" class="admin-btn admin-btn--brand" @click="startCreate">
          <Plus class="h-4 w-4" :stroke-width="2.4" />
          <span>Tambah Layanan</span>
        </button>
      </template>
    </AdminPageHeader>

    <div v-if="loadError" class="admin-card flex flex-col items-start gap-3 p-6 sm:flex-row sm:items-center sm:justify-between">
      <p class="text-sm font-semibold text-red-700">{{ loadError }}</p>
      <button type="button" class="admin-btn admin-btn--soft admin-btn--sm" @click="load">Coba lagi</button>
    </div>

    <div v-else-if="pending" class="grid gap-4">
      <div v-for="n in 3" :key="n" class="admin-card h-32 animate-pulse bg-white/70" />
    </div>

    <div v-else-if="!items.length" class="admin-card flex flex-col items-center px-6 py-14 text-center">
      <span class="flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-soft text-brand">
        <Layers class="h-6 w-6" :stroke-width="2" />
      </span>
      <h2 class="mt-4 font-display text-[19px] font-extrabold tracking-[-0.03em] text-ink">Belum ada layanan</h2>
      <p class="mt-1.5 max-w-sm text-[13px] leading-relaxed text-ink-soft">
        Tambahkan layanan pertama agar tampil di bagian “Layanan Kami” pada beranda.
      </p>
      <button type="button" class="admin-btn admin-btn--brand mt-5" @click="startCreate">
        <Plus class="h-4 w-4" :stroke-width="2.4" />
        <span>Tambah Layanan</span>
      </button>
    </div>

    <div v-else class="grid gap-4">
      <article
        v-for="item in items"
        :key="item.id"
        class="admin-card flex flex-col gap-4 p-5 transition-shadow duration-200 hover:shadow-[0_24px_50px_-36px_rgba(60,36,10,0.45)] sm:flex-row sm:items-center sm:p-6"
        :class="!item.isActive ? 'opacity-70' : ''"
      >
        <div class="flex min-w-0 flex-1 items-start gap-4">
          <span
            class="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl"
            :class="item.featured ? 'bg-brand text-white' : 'bg-brand-soft text-brand'"
          >
            <component :is="resolveServiceIcon(item.icon)" class="h-[22px] w-[22px]" :stroke-width="2" />
          </span>
          <div class="min-w-0">
            <div class="flex flex-wrap items-center gap-x-2 gap-y-1">
              <span class="font-display text-[11px] font-extrabold tracking-[0.18em] text-ink-mute">
                {{ item.number }}
              </span>
              <h2 class="font-display text-[17px] font-extrabold tracking-[-0.025em] text-ink">
                {{ item.title }}
              </h2>
              <span v-if="item.featured" class="admin-badge bg-brand-soft text-brand-dark">Unggulan</span>
              <span v-if="!item.isActive" class="admin-badge bg-black/[0.06] text-ink-soft">Nonaktif</span>
            </div>
            <p class="mt-1 text-[12px] font-bold text-brand">{{ item.tag || 'Tanpa label' }}</p>
            <p class="mt-1.5 line-clamp-2 max-w-2xl text-[13px] leading-relaxed text-ink-soft">
              {{ item.description }}
            </p>
            <p class="mt-2 text-[11px] font-semibold text-ink-mute">Urutan tampil: {{ item.sortOrder }}</p>
          </div>
        </div>

        <div class="flex shrink-0 flex-wrap items-center gap-2">
          <button type="button" class="admin-btn admin-btn--soft admin-btn--sm" @click="openEdit(item)">
            <Pencil class="h-3.5 w-3.5" :stroke-width="2.3" />
            <span>Edit</span>
          </button>
          <button type="button" class="admin-btn admin-btn--danger admin-btn--sm" @click="askDelete(item)">
            <Trash2 class="h-3.5 w-3.5" :stroke-width="2.3" />
            <span>Hapus</span>
          </button>
        </div>
      </article>
    </div>

    <!-- Modal form -->
    <AdminModal
      :open="modalOpen"
      :title="editingId === null ? 'Tambah Layanan' : 'Edit Layanan'"
      description="Perubahan akan tampil di situs setelah disimpan."
      size="lg"
      @close="closeModal"
    >
      <form id="service-form" class="grid gap-4 sm:grid-cols-2" @submit.prevent="save">
        <div>
          <label for="svc-number" class="admin-label">Nomor urut tampilan</label>
          <input id="svc-number" v-model="form.number" type="text" class="admin-input" maxlength="8" placeholder="01" :disabled="saving" required />
        </div>
        <div>
          <label for="svc-sort" class="admin-label">Urutan tampil</label>
          <input id="svc-sort" v-model.number="form.sortOrder" type="number" min="0" max="9999" class="admin-input" :disabled="saving" required />
        </div>
        <div class="sm:col-span-2">
          <label for="svc-title" class="admin-label">Nama layanan</label>
          <input id="svc-title" v-model="form.title" type="text" class="admin-input" maxlength="160" placeholder="Contoh: Pengiriman Darat" :disabled="saving" required />
        </div>
        <div class="sm:col-span-2">
          <label for="svc-tag" class="admin-label">Label kecil</label>
          <input id="svc-tag" v-model="form.tag" type="text" class="admin-input" maxlength="160" placeholder="Contoh: Distribusi darat" :disabled="saving" />
        </div>
        <div class="sm:col-span-2">
          <label for="svc-desc" class="admin-label">Deskripsi</label>
          <textarea id="svc-desc" v-model="form.description" rows="3" class="admin-input resize-y" maxlength="1000" placeholder="Jelaskan layanan ini secara singkat..." :disabled="saving" required />
        </div>
        <div>
          <label for="svc-icon" class="admin-label">Ikon</label>
          <select id="svc-icon" v-model="form.icon" class="admin-input" :disabled="saving">
            <option v-for="option in SERVICE_ICON_OPTIONS" :key="option.value" :value="option.value">
              {{ option.label }}
            </option>
          </select>
        </div>
        <div class="flex flex-col justify-end gap-2.5 pb-1">
          <label class="inline-flex cursor-pointer items-center gap-2.5 text-[13px] font-bold text-ink">
            <input v-model="form.featured" type="checkbox" class="h-4 w-4 accent-[#ff6b1a]" :disabled="saving" />
            <span>Jadikan kartu unggulan (oranye)</span>
          </label>
          <label class="inline-flex cursor-pointer items-center gap-2.5 text-[13px] font-bold text-ink">
            <input v-model="form.isActive" type="checkbox" class="h-4 w-4 accent-[#ff6b1a]" :disabled="saving" />
            <span>Tampilkan di situs</span>
          </label>
        </div>
        <p
          v-if="formError"
          class="rounded-2xl border border-red-100 bg-red-50 px-4 py-3 text-[13px] font-semibold text-red-700 sm:col-span-2"
          role="alert"
        >
          {{ formError }}
        </p>
      </form>
      <template #footer>
        <button type="button" class="admin-btn admin-btn--soft" :disabled="saving" @click="closeModal">Batal</button>
        <button type="submit" form="service-form" class="admin-btn admin-btn--brand" :disabled="saving">
          {{ saving ? 'Menyimpan...' : 'Simpan Layanan' }}
        </button>
      </template>
    </AdminModal>

    <AdminConfirm
      :open="!!deleteTarget"
      title="Hapus layanan?"
      :message="`Layanan “${deleteTarget?.title || ''}” akan dihapus permanen dari database. Tindakan ini tidak bisa dibatalkan.`"
      :loading="deleting"
      @cancel="cancelDelete"
      @confirm="confirmDelete"
    />
  </div>
</template>
