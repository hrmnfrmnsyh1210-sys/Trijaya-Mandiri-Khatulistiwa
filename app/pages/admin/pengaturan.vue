<script setup lang="ts">
import { Building2, FileText, ImageIcon, Landmark, LayoutGrid, Phone, RotateCcw, Save } from 'lucide-vue-next'
import {
  ADMIN_TOGGLEABLE_MENU_GROUPS,
  parseHiddenAdminMenus,
  type SiteSettings,
} from '#shared/content'

useHead({ title: 'Pengaturan Situs · Admin Trijaya Mandiri' })
definePageMeta({ layout: 'admin', middleware: 'auth' })

const toast = useAdminToast()
const { data, error, refresh } = await useFetch<SiteSettings>('/api/admin/settings')

const form = reactive<SiteSettings>({
  companyName: '',
  tagline: '',
  whatsappNumber: '',
  email: '',
  address: '',
  workingHours: '',
  heroShipUrl: '',
  npwp: '',
  letterheadAddress: '',
  letterheadPhone: '',
  letterheadEmail: '',
  city: '',
  signerName: '',
  signerTitle: '',
  bankName: '',
  bankAccountNumber: '',
  bankAccountName: '',
  documentPrefix: '',
  hiddenAdminMenus: '[]',
})

const hiddenMenusState = useState<string[]>('admin-hidden-menus', () => [])

const hiddenMenuList = computed<string[]>(() => parseHiddenAdminMenus(form.hiddenAdminMenus))

const isMenuEnabled = (to: string) => !hiddenMenuList.value.includes(to)

const toggleMenuVisibility = (to: string) => {
  const current = new Set(hiddenMenuList.value)
  if (current.has(to)) {
    current.delete(to)
  } else {
    current.add(to)
  }
  form.hiddenAdminMenus = JSON.stringify(Array.from(current))
}

const enableAllMenus = () => {
  form.hiddenAdminMenus = '[]'
}

const syncForm = (source?: SiteSettings | null) => {
  if (!source) return
  Object.assign(form, source)
}

watch(data, (value) => syncForm(value), { immediate: true })

const saving = ref(false)
const formError = ref('')

const waPreview = computed(() => {
  const digits = form.whatsappNumber.replace(/\D/g, '')
  if (!digits) return ''
  const normalized = digits.startsWith('0') ? `62${digits.slice(1)}` : digits
  return `https://wa.me/${normalized}`
})

const resetForm = () => {
  if (saving.value) return
  syncForm(data.value)
  formError.value = ''
}

const save = async () => {
  if (saving.value) return
  saving.value = true
  formError.value = ''
  try {
    const updated = await $fetch<SiteSettings>('/api/admin/settings', {
      method: 'PUT',
      body: { ...form },
    })
    data.value = updated
    syncForm(updated)
    hiddenMenusState.value = parseHiddenAdminMenus(updated.hiddenAdminMenus)
    await refreshNuxtData('admin-sidebar-settings')
    toast.success('Pengaturan situs berhasil disimpan.')
  } catch (err) {
    if (isUnauthorizedError(err)) {
      await navigateTo('/admin/login')
      return
    }
    formError.value = getApiErrorMessage(err, 'Gagal menyimpan pengaturan.')
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <div>
    <AdminPageHeader
      eyebrow="Konten Situs"
      title="Pengaturan Situs"
      description="Perbarui identitas perusahaan, kontak WhatsApp, dan informasi lain yang tampil di seluruh halaman situs."
    >
      <template #actions>
        <button type="button" class="admin-btn admin-btn--soft" :disabled="saving || !data" @click="resetForm">
          <RotateCcw class="h-4 w-4" :stroke-width="2.2" />
          <span>Batalkan perubahan</span>
        </button>
        <button type="submit" form="settings-form" class="admin-btn admin-btn--brand" :disabled="saving || !data">
          <Save class="h-4 w-4" :stroke-width="2.2" />
          <span>{{ saving ? 'Menyimpan...' : 'Simpan Perubahan' }}</span>
        </button>
      </template>
    </AdminPageHeader>

    <div v-if="error && !data" class="admin-card flex flex-col items-start gap-3 p-6 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <p class="text-sm font-extrabold text-ink">Gagal memuat pengaturan.</p>
        <p class="mt-1 text-[13px] text-ink-soft">{{ getApiErrorMessage(error, 'Periksa koneksi database lalu coba lagi.') }}</p>
      </div>
      <button type="button" class="admin-btn admin-btn--soft admin-btn--sm" @click="refresh()">Coba lagi</button>
    </div>

    <form v-else id="settings-form" class="grid gap-5 lg:grid-cols-2" @submit.prevent="save">
      <!-- Identitas -->
      <section class="admin-card p-5 sm:p-6">
        <div class="flex items-start gap-3">
          <span class="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-brand-soft text-brand">
            <Building2 class="h-5 w-5" :stroke-width="2.1" />
          </span>
          <div>
            <h2 class="font-display text-[18px] font-extrabold tracking-[-0.03em] text-ink">Identitas Perusahaan</h2>
            <p class="mt-1 text-[12.5px] leading-relaxed text-ink-soft">
              Nama dan tagline tampil di judul situs, footer, serta pesan WhatsApp otomatis.
            </p>
          </div>
        </div>

        <div class="mt-6 space-y-4">
          <div>
            <label for="set-company" class="admin-label">Nama perusahaan</label>
            <input
              id="set-company"
              v-model="form.companyName"
              type="text"
              class="admin-input"
              maxlength="160"
              placeholder="PT Trijaya Mandiri Khatulistiwa"
              :disabled="saving"
              required
            />
          </div>

          <div>
            <label for="set-tagline" class="admin-label">Tagline</label>
            <textarea
              id="set-tagline"
              v-model="form.tagline"
              rows="3"
              class="admin-input resize-y"
              maxlength="400"
              placeholder="Deskripsi singkat perusahaan"
              :disabled="saving"
            />
            <p class="mt-1.5 text-[11.5px] text-ink-mute">Tampil di bawah logo pada footer.</p>
          </div>

          <div>
            <label for="set-hero" class="admin-label">Gambar utama hero</label>
            <input
              id="set-hero"
              v-model="form.heroShipUrl"
              type="text"
              class="admin-input"
              maxlength="300"
              placeholder="/images/hero-trijaya-hub-v2.png"
              :disabled="saving"
            />
            <p class="mt-1.5 text-[11.5px] text-ink-mute">
              Path file di folder <code class="rounded bg-cream px-1 font-semibold text-ink-soft">public</code> (diawali “/”) atau URL lengkap https://.
            </p>
            <div v-if="form.heroShipUrl" class="mt-3 flex items-center justify-center rounded-2xl border border-black/[0.05] bg-[#f7faf7] p-3">
              <img
                :src="form.heroShipUrl"
                alt="Pratinjau ilustrasi hero"
                class="h-28 w-auto max-w-full object-contain"
                loading="lazy"
              />
            </div>
          </div>
        </div>
      </section>

      <!-- Kontak -->
      <section class="admin-card p-5 sm:p-6">
        <div class="flex items-start gap-3">
          <span class="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-brand-soft text-brand">
            <Phone class="h-5 w-5" :stroke-width="2.1" />
          </span>
          <div>
            <h2 class="font-display text-[18px] font-extrabold tracking-[-0.03em] text-ink">Kontak &amp; Operasional</h2>
            <p class="mt-1 text-[12.5px] leading-relaxed text-ink-soft">
              Semua tombol WhatsApp di situs otomatis mengarah ke nomor di bawah ini.
            </p>
          </div>
        </div>

        <div class="mt-6 space-y-4">
          <div>
            <label for="set-wa" class="admin-label">Nomor WhatsApp</label>
            <input
              id="set-wa"
              v-model="form.whatsappNumber"
              type="tel"
              inputmode="tel"
              class="admin-input"
              maxlength="30"
              placeholder="085705041136"
              :disabled="saving"
              required
            />
            <p v-if="waPreview" class="mt-1.5 flex flex-wrap items-center gap-1.5 text-[11.5px] text-ink-mute">
              <span>Tautan otomatis:</span>
              <a
                :href="waPreview"
                target="_blank"
                rel="noopener noreferrer"
                class="font-semibold text-brand hover:text-ink"
              >
                {{ waPreview }}
              </a>
            </p>
            <p v-else class="mt-1.5 text-[11.5px] text-ink-mute">
              Gunakan format 08xx atau 628xx. Awalan 0 otomatis diubah menjadi 62.
            </p>
          </div>

          <div>
            <label for="set-email" class="admin-label">Email</label>
            <input
              id="set-email"
              v-model="form.email"
              type="text"
              class="admin-input"
              maxlength="190"
              placeholder="info@trijayamandiri.id"
              :disabled="saving"
            />
            <p class="mt-1.5 text-[11.5px] text-ink-mute">Kosongkan atau biarkan [EMAIL] untuk menyembunyikan dari footer.</p>
          </div>

          <div>
            <label for="set-address" class="admin-label">Alamat</label>
            <textarea
              id="set-address"
              v-model="form.address"
              rows="2"
              class="admin-input resize-y"
              maxlength="400"
              placeholder="Alamat kantor / gudang"
              :disabled="saving"
            />
          </div>

          <div>
            <label for="set-hours" class="admin-label">Jam kerja</label>
            <input
              id="set-hours"
              v-model="form.workingHours"
              type="text"
              class="admin-input"
              maxlength="200"
              placeholder="Senin – Sabtu, 08.00 – 17.00 WIB"
              :disabled="saving"
            />
          </div>
        </div>
      </section>

      <!-- Kop surat & dokumen -->
      <section class="admin-card p-5 sm:p-6">
        <div class="flex items-start gap-3">
          <span class="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-brand-soft text-brand">
            <FileText class="h-5 w-5" :stroke-width="2.1" />
          </span>
          <div>
            <h2 class="font-display text-[18px] font-extrabold tracking-[-0.03em] text-ink">Kop Surat &amp; Dokumen</h2>
            <p class="mt-1 text-[12.5px] leading-relaxed text-ink-soft">
              Tampil pada kop surat penawaran dan invoice. Logo kop diambil dari <code class="rounded bg-cream px-1 font-semibold text-ink-soft">public/images/logo-tjmk.png</code>.
            </p>
          </div>
        </div>

        <div class="mt-6 space-y-4">
          <div>
            <label for="set-lh-address" class="admin-label">Alamat kop surat</label>
            <textarea
              id="set-lh-address"
              v-model="form.letterheadAddress"
              rows="2"
              class="admin-input resize-y"
              maxlength="400"
              placeholder="Jl. Budi Utomo Komp. Purnajaya I No. 28, Kel. Siantan Hilir, Pontianak Utara – Kalimantan Barat"
              :disabled="saving"
            />
          </div>

          <div class="grid gap-4 sm:grid-cols-2">
            <div>
              <label for="set-lh-phone" class="admin-label">Telp / WhatsApp kop</label>
              <input
                id="set-lh-phone"
                v-model="form.letterheadPhone"
                type="text"
                class="admin-input"
                maxlength="40"
                placeholder="+6289694519981"
                :disabled="saving"
              />
            </div>
            <div>
              <label for="set-lh-email" class="admin-label">Email kop</label>
              <input
                id="set-lh-email"
                v-model="form.letterheadEmail"
                type="text"
                class="admin-input"
                maxlength="190"
                placeholder="trijayamandirikhatulistiwa277@gmail.com"
                :disabled="saving"
              />
            </div>
            <div>
              <label for="set-npwp" class="admin-label">NPWP</label>
              <input
                id="set-npwp"
                v-model="form.npwp"
                type="text"
                class="admin-input"
                maxlength="40"
                placeholder="266643907707000"
                :disabled="saving"
              />
            </div>
            <div>
              <label for="set-city" class="admin-label">Kota (tanggal surat)</label>
              <input
                id="set-city"
                v-model="form.city"
                type="text"
                class="admin-input"
                maxlength="80"
                placeholder="Pontianak"
                :disabled="saving"
              />
            </div>
          </div>

          <div>
            <label for="set-prefix" class="admin-label">Kode dokumen (prefix nomor otomatis)</label>
            <input
              id="set-prefix"
              v-model="form.documentPrefix"
              type="text"
              class="admin-input uppercase"
              maxlength="12"
              placeholder="TJMK"
              :disabled="saving"
            />
            <p class="mt-1.5 text-[11.5px] text-ink-mute">
              Contoh nomor otomatis: <span class="font-semibold text-ink-soft">001/{{ (form.documentPrefix || 'TJMK').toUpperCase() }}/XII/2026</span> (penawaran) dan
              <span class="font-semibold text-ink-soft">001/INV/{{ (form.documentPrefix || 'TJMK').toUpperCase() }}/2026</span> (invoice).
            </p>
          </div>
        </div>
      </section>

      <!-- Pembayaran & tanda tangan -->
      <section class="admin-card p-5 sm:p-6">
        <div class="flex items-start gap-3">
          <span class="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-brand-soft text-brand">
            <Landmark class="h-5 w-5" :stroke-width="2.1" />
          </span>
          <div>
            <h2 class="font-display text-[18px] font-extrabold tracking-[-0.03em] text-ink">Pembayaran &amp; Tanda Tangan</h2>
            <p class="mt-1 text-[12.5px] leading-relaxed text-ink-soft">
              Rekening tujuan transfer pada invoice dan nama penanda tangan di bagian bawah dokumen.
            </p>
          </div>
        </div>

        <div class="mt-6 space-y-4">
          <div class="grid gap-4 sm:grid-cols-2">
            <div>
              <label for="set-bank-name" class="admin-label">Nama bank</label>
              <input
                id="set-bank-name"
                v-model="form.bankName"
                type="text"
                class="admin-input"
                maxlength="80"
                placeholder="BCA"
                :disabled="saving"
              />
            </div>
            <div>
              <label for="set-bank-account" class="admin-label">Nomor rekening</label>
              <input
                id="set-bank-account"
                v-model="form.bankAccountNumber"
                type="text"
                inputmode="numeric"
                class="admin-input"
                maxlength="60"
                placeholder="3470217650"
                :disabled="saving"
              />
            </div>
          </div>

          <div>
            <label for="set-bank-owner" class="admin-label">Atas nama rekening</label>
            <input
              id="set-bank-owner"
              v-model="form.bankAccountName"
              type="text"
              class="admin-input"
              maxlength="120"
              placeholder="Rido Alfa Rizki"
              :disabled="saving"
            />
            <p class="mt-1.5 text-[11.5px] text-ink-mute">Kosongkan nama bank / rekening untuk menyembunyikan blok transfer di invoice.</p>
          </div>

          <div class="grid gap-4 sm:grid-cols-2">
            <div>
              <label for="set-signer-name" class="admin-label">Nama penanda tangan</label>
              <input
                id="set-signer-name"
                v-model="form.signerName"
                type="text"
                class="admin-input"
                maxlength="120"
                placeholder="Rido Alfa Rizki"
                :disabled="saving"
              />
            </div>
            <div>
              <label for="set-signer-title" class="admin-label">Jabatan</label>
              <input
                id="set-signer-title"
                v-model="form.signerTitle"
                type="text"
                class="admin-input"
                maxlength="120"
                placeholder="Direktur Utama"
                :disabled="saving"
              />
            </div>
          </div>
        </div>
      </section>

      <!-- Visibilitas Menu Sidebar Admin -->
      <section class="admin-card p-5 sm:p-6 lg:col-span-2">
        <div class="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div class="flex items-start gap-3">
            <span class="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-brand-soft text-brand">
              <LayoutGrid class="h-5 w-5" :stroke-width="2.1" />
            </span>
            <div>
              <h2 class="font-display text-[18px] font-extrabold tracking-[-0.03em] text-ink">
                Visibilitas Menu Sidebar Admin
              </h2>
              <p class="mt-1 text-[12.5px] leading-relaxed text-ink-soft">
                Matikan menu yang tidak sedang digunakan agar sidebar lebih ringkas. Menu <strong>Dashboard</strong> dan <strong>Pengaturan Situs</strong> selalu aktif.
              </p>
            </div>
          </div>
          <button
            v-if="hiddenMenuList.length"
            type="button"
            class="admin-btn admin-btn--soft admin-btn--sm shrink-0"
            :disabled="saving"
            @click="enableAllMenus"
          >
            Aktifkan Semua ({{ hiddenMenuList.length }} nonaktif)
          </button>
        </div>

        <div class="mt-6 grid gap-5 md:grid-cols-3">
          <div
            v-for="group in ADMIN_TOGGLEABLE_MENU_GROUPS"
            :key="group.title"
            class="rounded-2xl border border-black/[0.06] bg-[#f8faf8] p-4"
          >
            <p class="mb-3 text-[10.5px] font-extrabold uppercase tracking-[0.16em] text-ink-mute">
              {{ group.title }}
            </p>
            <div class="space-y-2">
              <button
                v-for="menu in group.items"
                :key="menu.to"
                type="button"
                role="switch"
                :aria-checked="isMenuEnabled(menu.to)"
                :disabled="saving"
                class="flex w-full items-center justify-between gap-3 rounded-xl border px-3 py-2.5 text-left transition"
                :class="
                  isMenuEnabled(menu.to)
                    ? 'border-black/[0.06] bg-white text-ink hover:border-brand/40'
                    : 'border-black/[0.04] bg-white/50 text-ink-mute'
                "
                @click="toggleMenuVisibility(menu.to)"
              >
                <span class="text-[13px] font-bold" :class="!isMenuEnabled(menu.to) ? 'line-through' : ''">
                  {{ menu.label }}
                </span>
                <span
                  class="relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors"
                  :class="isMenuEnabled(menu.to) ? 'bg-brand' : 'bg-black/20'"
                >
                  <span
                    class="inline-block h-3.5 w-3.5 rounded-full bg-white shadow transition-transform"
                    :class="isMenuEnabled(menu.to) ? 'translate-x-[18px]' : 'translate-x-[3px]'"
                  />
                </span>
              </button>
            </div>
          </div>
        </div>
      </section>

      <p
        v-if="formError"
        class="rounded-2xl border border-red-100 bg-red-50 px-4 py-3 text-[13px] font-semibold text-red-700 lg:col-span-2"
        role="alert"
      >
        {{ formError }}
      </p>

      <div
        class="flex flex-col gap-3 rounded-[24px] border border-black/[0.06] bg-white/70 px-5 py-4 sm:flex-row sm:items-center sm:justify-between lg:col-span-2"
      >
        <p class="flex items-center gap-2 text-[12.5px] text-ink-soft">
          <ImageIcon class="h-4 w-4 shrink-0 text-brand" :stroke-width="2.1" />
          Perubahan langsung tersimpan ke TiDB dan tampil saat halaman situs dimuat ulang.
        </p>
        <div class="flex shrink-0 items-center gap-2">
          <button type="button" class="admin-btn admin-btn--soft admin-btn--sm" :disabled="saving || !data" @click="resetForm">
            Batal
          </button>
          <button type="submit" class="admin-btn admin-btn--brand admin-btn--sm" :disabled="saving || !data">
            <Save class="h-3.5 w-3.5" :stroke-width="2.4" />
            <span>{{ saving ? 'Menyimpan...' : 'Simpan Perubahan' }}</span>
          </button>
        </div>
      </div>
    </form>
  </div>
</template>
