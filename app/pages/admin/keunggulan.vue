<script setup lang="ts">
import { Pencil, Plus, Sparkles, Trash2 } from 'lucide-vue-next'
import type { AdvantageContent, AdvantageIconName } from '#shared/content'

useHead({ title: 'Keunggulan · Admin Trijaya Mandiri' })
definePageMeta({ layout: 'admin', middleware: 'auth' })

interface AdvantageForm {
  number: string
  title: string
  description: string
  icon: AdvantageIconName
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
} = useAdminCollection<AdvantageContent, AdvantageForm>(
  '/api/admin/advantages',
  () => ({
    number: '01',
    title: '',
    description: '',
    icon: 'shield',
    sortOrder: 10,
    isActive: true,
  }),
  (item) => ({
    number: item.number,
    title: item.title,
    description: item.description,
    icon: item.icon,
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
      title="Kelola Keunggulan"
      description="Atur poin keunggulan pada bagian “Kenapa Trijaya” di beranda. Keunggulan nonaktif tidak ditampilkan di situs."
    >
      <template #actions>
        <button type="button" class="admin-btn admin-btn--brand" @click="startCreate">
          <Plus class="h-4 w-4" :stroke-width="2.4" />
          <span>Tambah Keunggulan</span>
        </button>
      </template>
    </AdminPageHeader>

    <div v-if="loadError" class="admin-card flex flex-col items-start gap-3 p-6 sm:flex-row sm:items-center sm:justify-between">
      <p class="text-sm font-semibold text-red-700">{{ loadError }}</p>
      <button type="button" class="admin-btn admin-btn--soft admin-btn--sm" @click="load">Coba lagi</button>
    </div>

    <div v-else-if="pending" class="grid gap-4">
      <div v-for="n in 3" :key="n" class="admin-card h-28 animate-pulse bg-white/70" />
    </div>

    <div v-else-if="!items.length" class="admin-card flex flex-col items-center px-6 py-14 text-center">
      <span class="flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-soft text-brand">
        <Sparkles class="h-6 w-6" :stroke-width="2" />
      </span>
      <h2 class="mt-4 font-display text-[19px] font-extrabold tracking-[-0.03em] text-ink">Belum ada keunggulan</h2>
      <p class="mt-1.5 max-w-sm text-[13px] leading-relaxed text-ink-soft">
        Tambahkan poin keunggulan pertama untuk bagian “Kenapa Trijaya” di beranda.
      </p>
      <button type="button" class="admin-btn admin-btn--brand mt-5" @click="startCreate">
        <Plus class="h-4 w-4" :stroke-width="2.4" />
        <span>Tambah Keunggulan</span>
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
          <span class="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-brand-soft text-brand">
            <component :is="resolveAdvantageIcon(item.icon)" class="h-[22px] w-[22px]" :stroke-width="2" />
          </span>
          <div class="min-w-0">
            <div class="flex flex-wrap items-center gap-x-2 gap-y-1">
              <span class="font-display text-[11px] font-extrabold tracking-[0.18em] text-ink-mute">
                {{ item.number }}
              </span>
              <h2 class="font-display text-[17px] font-extrabold tracking-[-0.025em] text-ink">
                {{ item.title }}
              </h2>
              <span v-if="!item.isActive" class="admin-badge bg-black/[0.06] text-ink-soft">Nonaktif</span>
            </div>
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

    <AdminModal
      :open="modalOpen"
      :title="editingId === null ? 'Tambah Keunggulan' : 'Edit Keunggulan'"
      description="Perubahan akan tampil di situs setelah disimpan."
      size="lg"
      @close="closeModal"
    >
      <form id="advantage-form" class="grid gap-4 sm:grid-cols-2" @submit.prevent="save">
        <div>
          <label for="adv-number" class="admin-label">Nomor urut tampilan</label>
          <input id="adv-number" v-model="form.number" type="text" class="admin-input" maxlength="8" placeholder="01" :disabled="saving" required />
        </div>
        <div>
          <label for="adv-sort" class="admin-label">Urutan tampil</label>
          <input id="adv-sort" v-model.number="form.sortOrder" type="number" min="0" max="9999" class="admin-input" :disabled="saving" required />
        </div>
        <div class="sm:col-span-2">
          <label for="adv-title" class="admin-label">Judul keunggulan</label>
          <input id="adv-title" v-model="form.title" type="text" class="admin-input" maxlength="160" placeholder="Contoh: Penanganan Terukur" :disabled="saving" required />
        </div>
        <div class="sm:col-span-2">
          <label for="adv-desc" class="admin-label">Deskripsi</label>
          <textarea id="adv-desc" v-model="form.description" rows="3" class="admin-input resize-y" maxlength="1000" placeholder="Jelaskan keunggulan ini secara singkat..." :disabled="saving" required />
        </div>
        <div>
          <label for="adv-icon" class="admin-label">Ikon</label>
          <select id="adv-icon" v-model="form.icon" class="admin-input" :disabled="saving">
            <option v-for="option in ADVANTAGE_ICON_OPTIONS" :key="option.value" :value="option.value">
              {{ option.label }}
            </option>
          </select>
        </div>
        <div class="flex items-end pb-1">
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
        <button type="submit" form="advantage-form" class="admin-btn admin-btn--brand" :disabled="saving">
          {{ saving ? 'Menyimpan...' : 'Simpan Keunggulan' }}
        </button>
      </template>
    </AdminModal>

    <AdminConfirm
      :open="!!deleteTarget"
      title="Hapus keunggulan?"
      :message="`Keunggulan “${deleteTarget?.title || ''}” akan dihapus permanen dari database. Tindakan ini tidak bisa dibatalkan.`"
      :loading="deleting"
      @cancel="cancelDelete"
      @confirm="confirmDelete"
    />
  </div>
</template>
