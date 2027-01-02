<script setup lang="ts">
import {
  ArrowLeft,
  Building2,
  ChevronDown,
  ChevronUp,
  Container,
  FileText,
  ListPlus,
  MessageCircle,
  Plus,
  Printer,
  ReceiptText,
  Save,
  Search,
  Trash2,
  UserRound,
} from 'lucide-vue-next'
import { DEFAULT_SETTINGS, type SiteSettings } from '#shared/content'
import {
  buildDocumentWhatsappMessage,
  buildQuoteClosing,
  buildQuoteIntro,
  buildWhatsappLink,
  computeDocumentTotals,
  createEmptyDocumentItem,
  DEFAULT_QUOTE_SUBJECT,
  DOCUMENT_STATUS_LABELS,
  DOCUMENT_STATUSES,
  formatDateId,
  formatNumberId,
  formatRupiah,
  terbilangRupiah,
  todayIso,
  type CustomerRecord,
  type DocumentItem,
  type DocumentRecord,
  type DocumentStatus,
  type DocumentType,
} from '#shared/documents'
import { currentMonthIso } from '#shared/expenses'
import {
  CONTAINER_SIZE_BADGE_CLASSES,
  formatDayNameId,
  type DriverLoadListResponse,
  type DriverLoadRecord,
} from '#shared/loads'

const props = defineProps<{
  type: DocumentType
  id?: number
}>()

const isInvoice = computed(() => props.type === 'invoice')
const isEdit = computed(() => props.id !== undefined)
const route = useRoute()
const toast = useAdminToast()

const config = computed(() => ({
  label: isInvoice.value ? 'Invoice' : 'Penawaran',
  basePath: isInvoice.value ? '/admin/invoice' : '/admin/penawaran',
}))

useHead({
  title: computed(
    () => `${isEdit.value ? 'Edit' : 'Buat'} ${config.value.label} · Admin Trijaya Mandiri`,
  ),
})

const requestHeaders = useRequestHeaders(['cookie'])

const { data: fetched, error: fetchError } = await useAsyncData(
  `admin-document-editor-${props.type}-${props.id ?? 'new'}`,
  async () => {
    const [settings, customers] = await Promise.all([
      $fetch<SiteSettings>('/api/admin/settings', { headers: requestHeaders }),
      $fetch<CustomerRecord[]>('/api/admin/customers', { headers: requestHeaders }),
    ])
    if (props.id) {
      const res = await $fetch<{ document: DocumentRecord; settings: SiteSettings }>(
        `/api/admin/documents/${props.id}`,
        { headers: requestHeaders },
      )
      return { settings: res.settings, customers, document: res.document, nextNumber: '' }
    }
    const next = await $fetch<{ number: string }>('/api/admin/documents/next-number', {
      query: { type: props.type },
      headers: requestHeaders,
    })
    return { settings, customers, document: null, nextNumber: next.number }
  },
)

const settings = computed<SiteSettings>(() => fetched.value?.settings ?? DEFAULT_SETTINGS)
const customers = computed<CustomerRecord[]>(() => fetched.value?.customers ?? [])
const originalDoc = computed<DocumentRecord | null>(() => fetched.value?.document ?? null)

const defaultStatus: DocumentStatus = props.type === 'invoice' ? 'belum_bayar' : 'draft'

const form = reactive({
  number: '',
  docDate: todayIso(),
  status: defaultStatus as DocumentStatus,
  customerId: null as number | null,
  customerName: '',
  customerAttn: props.type === 'invoice' ? '' : 'Pimpinan',
  customerAddress: '',
  customerPhone: '',
  customerEmail: '',
  subject: DEFAULT_QUOTE_SUBJECT,
  intro: '',
  closing: '',
  notes: '',
  items: [createEmptyDocumentItem()] as DocumentItem[],
  discount: 0,
  taxPercent: 0,
  paidAmount: 0,
})

const introAuto = ref(true)
const closingAuto = ref(true)

const applyCustomer = (customer: CustomerRecord) => {
  form.customerId = customer.id
  form.customerName = customer.name
  form.customerAttn = customer.contactName || (isInvoice.value ? '' : 'Pimpinan')
  form.customerAddress = customer.address
  form.customerPhone = customer.phone
  form.customerEmail = customer.email
}

// Inisialisasi form dari dokumen (mode edit) atau nomor berikutnya (mode buat baru).
if (originalDoc.value) {
  const doc = originalDoc.value
  form.number = doc.number
  form.docDate = doc.docDate
  form.status = doc.status
  form.customerId = doc.customerId
  form.customerName = doc.customerName
  form.customerAttn = doc.customerAttn
  form.customerAddress = doc.customerAddress
  form.customerPhone = doc.customerPhone
  form.customerEmail = doc.customerEmail
  form.subject = doc.subject || DEFAULT_QUOTE_SUBJECT
  form.intro = doc.intro
  form.closing = doc.closing
  form.notes = doc.notes
  form.items = doc.items.length ? doc.items.map((item) => ({ ...item })) : [createEmptyDocumentItem()]
  form.discount = doc.discount
  form.taxPercent = doc.taxPercent
  form.paidAmount = doc.paidAmount
  introAuto.value = false
  closingAuto.value = false
} else {
  form.number = fetched.value?.nextNumber || ''
  const presetCustomerId = Number(route.query.customer)
  if (presetCustomerId) {
    const preset = customers.value.find((customer) => customer.id === presetCustomerId)
    if (preset) applyCustomer(preset)
  }
}

/* --------------------------- Pelanggan --------------------------- */

const selectedCustomer = computed(
  () => customers.value.find((customer) => customer.id === form.customerId) ?? null,
)

const onCustomerSelect = (event: Event) => {
  const value = (event.target as HTMLSelectElement).value
  if (!value) {
    form.customerId = null
    return
  }
  const customer = customers.value.find((item) => item.id === Number(value))
  if (customer) applyCustomer(customer)
}

/* ----------------------------- Item ------------------------------ */

const itemAmount = (item: DocumentItem) => (Number(item.qty) || 0) * (Number(item.unitPrice) || 0)

const addItem = () => {
  form.items.push(createEmptyDocumentItem())
}

const removeItem = (index: number) => {
  if (form.items.length <= 1) {
    toast.error('Dokumen minimal memiliki satu item.')
    return
  }
  form.items.splice(index, 1)
}

const moveItem = (index: number, direction: -1 | 1) => {
  const target = index + direction
  if (target < 0 || target >= form.items.length) return
  const [moved] = form.items.splice(index, 1)
  if (moved) form.items.splice(target, 0, moved)
}

/* --------------------- Sinkronisasi dari Muatan -------------------- */

const loadPickerOpen = ref(false)
const loadPickerLoading = ref(false)
const loadPickerMonth = ref(currentMonthIso())
const loadPickerSearch = ref('')
const loadPickerRows = ref<DriverLoadRecord[]>([])
const loadPickerSelectedIds = ref<number[]>([])

const isBlankItem = (item: DocumentItem) =>
  !item.containerNo.trim()
  && !item.description.trim()
  && !item.detail.trim()
  && !(Number(item.unitPrice) > 0)

const loadToDocumentItem = (load: DriverLoadRecord): DocumentItem => {
  const detailParts = [
    `Kontainer ${load.containerSize}`,
    load.driverName ? `Supir: ${load.driverName}` : '',
    load.notes?.trim() || '',
  ].filter(Boolean)

  return {
    date: load.loadDate,
    containerNo: load.containerNo || '',
    description: load.destination,
    detail: detailParts.join(' · '),
    qty: 1,
    unit: load.containerSize,
    unitPrice: 0,
  }
}

const applyLoadsToInvoice = (loads: DriverLoadRecord[]) => {
  if (!loads.length) return
  const mapped = loads.map(loadToDocumentItem)
  if (form.items.length === 1 && form.items[0] && isBlankItem(form.items[0])) {
    form.items = mapped
  } else {
    form.items.push(...mapped)
  }

  // Isi otomatis pelanggan jika belum terisi dan muatan memiliki nama pemilik.
  if (!form.customerName.trim()) {
    const owner = loads.find((l) => l.ownerName?.trim())?.ownerName?.trim() || ''
    if (owner) {
      const matched = customers.value.find(
        (c) => c.name.trim().toLowerCase() === owner.toLowerCase(),
      )
      if (matched) applyCustomer(matched)
      else form.customerName = owner
    }
  }
}

const fetchLoadsForPicker = async () => {
  loadPickerLoading.value = true
  try {
    const query: Record<string, string> = {}
    if (loadPickerMonth.value) query.month = loadPickerMonth.value
    if (loadPickerSearch.value.trim()) query.search = loadPickerSearch.value.trim()
    const res = await $fetch<DriverLoadListResponse>('/api/admin/loads', {
      query,
      headers: requestHeaders,
    })
    loadPickerRows.value = res.items ?? []
  } catch {
    toast.error('Gagal memuat daftar muatan.')
  } finally {
    loadPickerLoading.value = false
  }
}

const openLoadPicker = async () => {
  loadPickerSelectedIds.value = []
  loadPickerOpen.value = true
  await fetchLoadsForPicker()
}

const togglePickerLoad = (id: number) => {
  const idx = loadPickerSelectedIds.value.indexOf(id)
  if (idx >= 0) loadPickerSelectedIds.value.splice(idx, 1)
  else loadPickerSelectedIds.value.push(id)
}

const allPickerSelected = computed(
  () =>
    loadPickerRows.value.length > 0
    && loadPickerRows.value.every((row) => loadPickerSelectedIds.value.includes(row.id)),
)

const toggleSelectAllPicker = () => {
  if (allPickerSelected.value) {
    loadPickerSelectedIds.value = []
  } else {
    loadPickerSelectedIds.value = loadPickerRows.value.map((row) => row.id)
  }
}

const confirmInsertLoads = () => {
  const selected = loadPickerRows.value.filter((row) => loadPickerSelectedIds.value.includes(row.id))
  if (!selected.length) return
  applyLoadsToInvoice(selected)
  toast.success(`${selected.length} muatan ditambahkan ke invoice. Silakan isi harga tagihan.`)
  loadPickerOpen.value = false
}

// Auto-import jika dibuka dari halaman Muatan via ?loadIds=1,2,3
onMounted(async () => {
  if (!isInvoice.value || isEdit.value) return
  const rawIds = typeof route.query.loadIds === 'string' ? route.query.loadIds : ''
  const ids = rawIds
    .split(',')
    .map((v) => Number(v.trim()))
    .filter((n) => Number.isInteger(n) && n > 0)
  if (!ids.length) return
  try {
    const res = await $fetch<DriverLoadListResponse>('/api/admin/loads', {
      headers: requestHeaders,
    })
    const idSet = new Set(ids)
    const matched = (res.items ?? []).filter((item) => idSet.has(item.id))
    if (matched.length) {
      applyLoadsToInvoice(matched)
      toast.success(`${matched.length} muatan berhasil disinkronkan ke invoice. Silakan isi harga tagihan.`)
    }
  } catch {
    toast.error('Gagal menarik data muatan yang dipilih.')
  }
})

/* ----------------------------- Total ----------------------------- */

const totals = computed(() =>
  computeDocumentTotals(form.items, Number(form.discount) || 0, Number(form.taxPercent) || 0),
)

const remaining = computed(() => Math.max(totals.value.total - (Number(form.paidAmount) || 0), 0))

const statusOptions = computed(() =>
  DOCUMENT_STATUSES[props.type].map((status) => ({
    value: status,
    label: DOCUMENT_STATUS_LABELS[status],
  })),
)

watch(
  () => form.status,
  (status) => {
    if (isInvoice.value && status !== 'sebagian') form.paidAmount = 0
  },
)

/* ---------------------- Teks pembuka & penutup ------------------- */

const introValue = computed(() =>
  introAuto.value ? buildQuoteIntro(settings.value.companyName, form.customerName) : form.intro,
)
const closingValue = computed(() =>
  closingAuto.value ? buildQuoteClosing(form.customerName) : form.closing,
)

const onIntroInput = (event: Event) => {
  form.intro = (event.target as HTMLTextAreaElement).value
  introAuto.value = false
}
const onClosingInput = (event: Event) => {
  form.closing = (event.target as HTMLTextAreaElement).value
  closingAuto.value = false
}

/* ------------------------- WhatsApp & cetak ---------------------- */

const whatsappHref = computed(() => {
  if (!props.id || !form.customerPhone.trim()) return ''
  const message = buildDocumentWhatsappMessage(
    {
      type: props.type,
      number: form.number,
      docDate: form.docDate,
      subject: isInvoice.value ? '' : form.subject,
      customerName: form.customerName,
      customerAttn: form.customerAttn,
      total: totals.value.total,
      status: form.status,
      paidAmount:
        isInvoice.value && form.status === 'lunas'
          ? totals.value.total
          : Number(form.paidAmount) || 0,
    },
    settings.value.companyName,
  )
  return buildWhatsappLink(form.customerPhone, message)
})

/* ----------------------------- Simpan ---------------------------- */

const saving = ref(false)
const formError = ref('')

const save = async () => {
  if (saving.value) return
  saving.value = true
  formError.value = ''
  const payload = {
    type: props.type,
    number: form.number,
    docDate: form.docDate,
    status: form.status,
    customerId: form.customerId,
    customerName: form.customerName,
    customerAttn: form.customerAttn,
    customerAddress: form.customerAddress,
    customerPhone: form.customerPhone,
    customerEmail: form.customerEmail,
    subject: isInvoice.value ? '' : form.subject,
    intro: isInvoice.value ? '' : introValue.value,
    closing: isInvoice.value ? '' : closingValue.value,
    notes: form.notes,
    items: form.items.map((item) => ({
      date: item.date || '',
      containerNo: item.containerNo || '',
      description: item.description || '',
      detail: item.detail || '',
      qty: Number(item.qty) || 0,
      unit: item.unit || '',
      unitPrice: Number(item.unitPrice) || 0,
    })),
    discount: Number(form.discount) || 0,
    taxPercent: Number(form.taxPercent) || 0,
    paidAmount: Number(form.paidAmount) || 0,
  }
  try {
    if (props.id) {
      await $fetch(`/api/admin/documents/${props.id}`, { method: 'PUT', body: payload })
      toast.success('Perubahan berhasil disimpan.')
    } else {
      const created = await $fetch<DocumentRecord>('/api/admin/documents', {
        method: 'POST',
        body: payload,
      })
      toast.success(`${config.value.label} ${created.number} berhasil dibuat.`)
      await navigateTo(`${config.value.basePath}/${created.id}`, { replace: true })
    }
  } catch (err) {
    if (isUnauthorizedError(err)) {
      await navigateTo('/admin/login')
      return
    }
    formError.value = getApiErrorMessage(err, 'Gagal menyimpan dokumen.')
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <div>
    <AdminPageHeader
      eyebrow="Dokumen"
      :title="`${isEdit ? 'Edit' : 'Buat'} ${config.label}`"
      :description="
        isInvoice
          ? 'Lengkapi data pelanggan dan item tagihan. Setelah disimpan, invoice dapat dicetak sebagai PDF dan dikirim via WhatsApp.'
          : 'Lengkapi data penerima dan rincian penawaran. Setelah disimpan, penawaran dapat dicetak sebagai PDF, dikirim via WhatsApp, dan dikonversi menjadi invoice.'
      "
    >
      <template #actions>
        <NuxtLink :to="config.basePath" class="admin-btn admin-btn--soft">
          <ArrowLeft class="h-4 w-4" :stroke-width="2.2" />
          <span>Kembali</span>
        </NuxtLink>
        <template v-if="isEdit && originalDoc">
          <a
            :href="`/admin/cetak/${originalDoc.id}?auto=1`"
            target="_blank"
            rel="noopener noreferrer"
            class="admin-btn admin-btn--ink"
          >
            <Printer class="h-4 w-4 text-brand" :stroke-width="2.2" />
            <span>Cetak / PDF</span>
          </a>
          <a
            v-if="whatsappHref"
            :href="whatsappHref"
            target="_blank"
            rel="noopener noreferrer"
            class="admin-btn admin-btn--soft"
          >
            <MessageCircle class="h-4 w-4 text-[#1f8a3d]" :stroke-width="2.2" />
            <span>Kirim via WhatsApp</span>
          </a>
        </template>
        <button type="submit" form="document-form" class="admin-btn admin-btn--brand" :disabled="saving">
          <Save class="h-4 w-4" :stroke-width="2.2" />
          <span>{{ saving ? 'Menyimpan...' : 'Simpan' }}</span>
        </button>
      </template>
    </AdminPageHeader>

    <!-- Gagal memuat -->
    <div
      v-if="fetchError || (isEdit && !originalDoc)"
      class="admin-card flex flex-col items-start gap-3 p-6 sm:flex-row sm:items-center sm:justify-between"
    >
      <div>
        <p class="text-sm font-extrabold text-ink">Gagal memuat dokumen.</p>
        <p class="mt-1 text-[13px] text-ink-soft">
          {{ getApiErrorMessage(fetchError, 'Dokumen tidak ditemukan atau koneksi database terputus.') }}
        </p>
      </div>
      <NuxtLink :to="config.basePath" class="admin-btn admin-btn--soft admin-btn--sm">Kembali ke daftar</NuxtLink>
    </div>

    <form
      v-else
      id="document-form"
      class="grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start"
      @submit.prevent="save"
    >
      <div class="grid gap-5">
        <!-- Informasi dokumen -->
        <section class="admin-card p-5 sm:p-6">
          <div class="flex items-start gap-3">
            <span class="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-brand-soft text-brand">
              <component :is="isInvoice ? ReceiptText : FileText" class="h-5 w-5" :stroke-width="2.1" />
            </span>
            <div>
              <h2 class="font-display text-[18px] font-extrabold tracking-[-0.03em] text-ink">
                Informasi {{ config.label }}
              </h2>
              <p class="mt-1 text-[12.5px] leading-relaxed text-ink-soft">
                Nomor otomatis dibuat berurutan. Anda tetap bisa mengubahnya secara manual bila perlu.
              </p>
            </div>
          </div>

          <div class="mt-6 grid gap-4 sm:grid-cols-2">
            <div>
              <label for="doc-number" class="admin-label">Nomor {{ config.label.toLowerCase() }}</label>
              <input
                id="doc-number"
                v-model="form.number"
                type="text"
                class="admin-input"
                maxlength="60"
                :placeholder="isInvoice ? '001/INV/TJMK/2026' : '001/TJMK/XII/2026'"
                :disabled="saving"
                required
              />
            </div>
            <div>
              <label for="doc-date" class="admin-label">Tanggal</label>
              <input
                id="doc-date"
                v-model="form.docDate"
                type="date"
                class="admin-input"
                :disabled="saving"
                required
              />
            </div>
            <div :class="isInvoice ? '' : 'sm:col-span-2'">
              <label for="doc-status" class="admin-label">Status</label>
              <select id="doc-status" v-model="form.status" class="admin-input" :disabled="saving">
                <option v-for="option in statusOptions" :key="option.value" :value="option.value">
                  {{ option.label }}
                </option>
              </select>
            </div>
            <div v-if="!isInvoice">
              <label for="doc-subject" class="admin-label">Hal / perihal</label>
              <input
                id="doc-subject"
                v-model="form.subject"
                type="text"
                class="admin-input"
                maxlength="190"
                placeholder="Surat Penawaran Jasa Trucking"
                :disabled="saving"
              />
            </div>
          </div>

          <div v-if="!isInvoice" class="mt-5 space-y-4">
            <div>
              <div class="mb-1.5 flex items-center justify-between gap-3">
                <label for="doc-intro" class="admin-label !mb-0">Paragraf pembuka</label>
                <button
                  v-if="!introAuto"
                  type="button"
                  class="text-[11.5px] font-bold text-brand transition hover:text-ink"
                  @click="introAuto = true"
                >
                  Gunakan teks bawaan
                </button>
              </div>
              <textarea
                id="doc-intro"
                :value="introValue"
                rows="3"
                class="admin-input resize-y"
                maxlength="2000"
                :disabled="saving"
                @input="onIntroInput"
              />
            </div>
            <div>
              <div class="mb-1.5 flex items-center justify-between gap-3">
                <label for="doc-closing" class="admin-label !mb-0">Paragraf penutup</label>
                <button
                  v-if="!closingAuto"
                  type="button"
                  class="text-[11.5px] font-bold text-brand transition hover:text-ink"
                  @click="closingAuto = true"
                >
                  Gunakan teks bawaan
                </button>
              </div>
              <textarea
                id="doc-closing"
                :value="closingValue"
                rows="3"
                class="admin-input resize-y"
                maxlength="2000"
                :disabled="saving"
                @input="onClosingInput"
              />
            </div>
          </div>
        </section>

        <!-- Pelanggan -->
        <section class="admin-card p-5 sm:p-6">
          <div class="flex items-start gap-3">
            <span class="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-brand-soft text-brand">
              <UserRound class="h-5 w-5" :stroke-width="2.1" />
            </span>
            <div>
              <h2 class="font-display text-[18px] font-extrabold tracking-[-0.03em] text-ink">
                Penerima / Pelanggan
              </h2>
              <p class="mt-1 text-[12.5px] leading-relaxed text-ink-soft">
                Pilih pelanggan tersimpan agar data otomatis terisi, atau isi manual. Pelanggan baru otomatis
                tersimpan ke daftar pelanggan saat dokumen disimpan.
              </p>
            </div>
          </div>

          <div class="mt-6 grid gap-4 sm:grid-cols-2">
            <div class="sm:col-span-2">
              <label for="doc-customer-pick" class="admin-label">Pilih dari pelanggan tersimpan</label>
              <select
                id="doc-customer-pick"
                class="admin-input"
                :value="form.customerId ?? ''"
                :disabled="saving"
                @change="onCustomerSelect"
              >
                <option value="">— Pelanggan baru / isi manual —</option>
                <option v-for="customer in customers" :key="customer.id" :value="customer.id">
                  {{ customer.name }}{{ customer.contactName ? ` — ${customer.contactName}` : '' }}
                </option>
              </select>
              <p v-if="selectedCustomer" class="mt-1.5 flex flex-wrap items-center gap-1.5 text-[11.5px] text-ink-mute">
                <Building2 class="h-3.5 w-3.5 text-brand" :stroke-width="2.2" />
                <span>Tertaut ke data pelanggan tersimpan.</span>
                <NuxtLink to="/admin/pelanggan" class="font-bold text-brand hover:text-ink">Kelola pelanggan</NuxtLink>
              </p>
            </div>

            <div>
              <label for="doc-customer-name" class="admin-label">
                {{ isInvoice ? 'Nama pelanggan / perusahaan' : 'Nama perusahaan / instansi' }}
              </label>
              <input
                id="doc-customer-name"
                v-model="form.customerName"
                type="text"
                class="admin-input"
                maxlength="190"
                placeholder="PT Tumbakmas Niagasakti"
                :disabled="saving"
                required
              />
            </div>
            <div>
              <label for="doc-customer-attn" class="admin-label">
                {{ isInvoice ? 'Keterangan penerima (opsional)' : 'Kepada Yth. (jabatan / gelar)' }}
              </label>
              <input
                id="doc-customer-attn"
                v-model="form.customerAttn"
                type="text"
                class="admin-input"
                maxlength="190"
                :placeholder="isInvoice ? 'CABANG KALIMANTAN BARAT' : 'Pimpinan'"
                :disabled="saving"
              />
            </div>
            <div class="sm:col-span-2">
              <label for="doc-customer-address" class="admin-label">Alamat penerima</label>
              <textarea
                id="doc-customer-address"
                v-model="form.customerAddress"
                rows="2"
                class="admin-input resize-y"
                maxlength="500"
                :placeholder="
                  isInvoice
                    ? 'Alamat pelanggan (opsional)'
                    : 'Kosongkan untuk menampilkan “di Tempat” pada surat'
                "
                :disabled="saving"
              />
            </div>
            <div>
              <label for="doc-customer-phone" class="admin-label">Nomor WhatsApp / telepon</label>
              <input
                id="doc-customer-phone"
                v-model="form.customerPhone"
                type="tel"
                inputmode="tel"
                class="admin-input"
                maxlength="40"
                placeholder="0812xxxxxxxx"
                :disabled="saving"
              />
              <p class="mt-1.5 text-[11.5px] text-ink-mute">Dipakai untuk tombol “Kirim via WhatsApp”.</p>
            </div>
            <div>
              <label for="doc-customer-email" class="admin-label">Email pelanggan (opsional)</label>
              <input
                id="doc-customer-email"
                v-model="form.customerEmail"
                type="text"
                class="admin-input"
                maxlength="190"
                placeholder="email@pelanggan.co.id"
                :disabled="saving"
              />
            </div>
          </div>
        </section>

        <!-- Item -->
        <section class="admin-card p-5 sm:p-6">
          <div class="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div class="flex items-start gap-3">
              <span class="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-brand-soft text-brand">
                <ListPlus class="h-5 w-5" :stroke-width="2.1" />
              </span>
              <div>
                <h2 class="font-display text-[18px] font-extrabold tracking-[-0.03em] text-ink">Item {{ config.label }}</h2>
                <p class="mt-1 text-[12.5px] leading-relaxed text-ink-soft">
                  {{
                    isInvoice
                      ? 'Satu baris untuk satu pengiriman / kontainer. Jumlah dihitung otomatis dari qty × harga satuan.'
                      : 'Isi uraian dan keterangan. Kosongkan harga bila penawaran hanya berupa rincian spesifikasi.'
                  }}
                </p>
              </div>
            </div>
            <div class="flex shrink-0 flex-wrap items-center gap-2">
              <button
                v-if="isInvoice"
                type="button"
                class="admin-btn admin-btn--soft admin-btn--sm"
                :disabled="saving"
                @click="openLoadPicker"
              >
                <Container class="h-3.5 w-3.5 text-brand" :stroke-width="2.2" />
                <span>Tarik dari Muatan</span>
              </button>
              <button type="button" class="admin-btn admin-btn--soft admin-btn--sm" :disabled="saving" @click="addItem">
                <Plus class="h-3.5 w-3.5" :stroke-width="2.4" />
                <span>Tambah Item</span>
              </button>
            </div>
          </div>

          <div class="mt-5 space-y-3">
            <div
              v-for="(item, index) in form.items"
              :key="index"
              class="rounded-2xl border border-black/[0.07] bg-[#f7faf7] p-4"
            >
              <div class="mb-3 flex items-center justify-between gap-2">
                <p class="text-[11px] font-extrabold uppercase tracking-[0.16em] text-ink-mute">
                  Item {{ index + 1 }}
                </p>
                <div class="flex items-center gap-1">
                  <button
                    type="button"
                    class="flex h-8 w-8 items-center justify-center rounded-full bg-white text-ink-soft shadow-sm transition hover:text-ink disabled:cursor-not-allowed disabled:opacity-35"
                    :disabled="index === 0 || saving"
                    :aria-label="`Naikkan item ${index + 1}`"
                    title="Naikkan"
                    @click="moveItem(index, -1)"
                  >
                    <ChevronUp class="h-4 w-4" :stroke-width="2.4" />
                  </button>
                  <button
                    type="button"
                    class="flex h-8 w-8 items-center justify-center rounded-full bg-white text-ink-soft shadow-sm transition hover:text-ink disabled:cursor-not-allowed disabled:opacity-35"
                    :disabled="index === form.items.length - 1 || saving"
                    :aria-label="`Turunkan item ${index + 1}`"
                    title="Turunkan"
                    @click="moveItem(index, 1)"
                  >
                    <ChevronDown class="h-4 w-4" :stroke-width="2.4" />
                  </button>
                  <button
                    type="button"
                    class="flex h-8 w-8 items-center justify-center rounded-full bg-[#fef2f2] text-red-600 transition hover:bg-red-600 hover:text-white disabled:cursor-not-allowed disabled:opacity-35"
                    :disabled="form.items.length <= 1 || saving"
                    :aria-label="`Hapus item ${index + 1}`"
                    title="Hapus item"
                    @click="removeItem(index)"
                  >
                    <Trash2 class="h-3.5 w-3.5" :stroke-width="2.3" />
                  </button>
                </div>
              </div>

              <!-- Baris 1: identitas item -->
              <div v-if="isInvoice" class="grid gap-3 sm:grid-cols-12">
                <div class="sm:col-span-4">
                  <label :for="`item-date-${index}`" class="admin-label">Tanggal</label>
                  <input :id="`item-date-${index}`" v-model="item.date" type="date" class="admin-input" :disabled="saving" />
                </div>
                <div class="sm:col-span-4">
                  <label :for="`item-cont-${index}`" class="admin-label">No. kontainer</label>
                  <input
                    :id="`item-cont-${index}`"
                    v-model="item.containerNo"
                    type="text"
                    class="admin-input"
                    maxlength="60"
                    placeholder="TEGU 7121072"
                    :disabled="saving"
                  />
                </div>
                <div class="sm:col-span-4">
                  <label :for="`item-desc-${index}`" class="admin-label">Tujuan</label>
                  <input
                    :id="`item-desc-${index}`"
                    v-model="item.description"
                    type="text"
                    class="admin-input"
                    maxlength="300"
                    placeholder="Singkawang"
                    :disabled="saving"
                  />
                </div>
              </div>
              <div v-else class="grid gap-3 sm:grid-cols-12">
                <div class="sm:col-span-5">
                  <label :for="`item-desc-${index}`" class="admin-label">Uraian</label>
                  <input
                    :id="`item-desc-${index}`"
                    v-model="item.description"
                    type="text"
                    class="admin-input"
                    maxlength="300"
                    placeholder="Contoh: Rute Singkawang"
                    :disabled="saving"
                  />
                </div>
                <div class="sm:col-span-7">
                  <label :for="`item-detail-${index}`" class="admin-label">Keterangan</label>
                  <input
                    :id="`item-detail-${index}`"
                    v-model="item.detail"
                    type="text"
                    class="admin-input"
                    maxlength="400"
                    placeholder="Contoh: Trucking kapasitas 8 ton"
                    :disabled="saving"
                  />
                </div>
              </div>

              <!-- Baris 2: qty, satuan, harga, jumlah -->
              <div class="mt-3 grid gap-3 sm:grid-cols-12">
                <div v-if="isInvoice" class="sm:col-span-12">
                  <label :for="`item-detail-${index}`" class="admin-label">Keterangan (opsional)</label>
                  <input
                    :id="`item-detail-${index}`"
                    v-model="item.detail"
                    type="text"
                    class="admin-input"
                    maxlength="400"
                    placeholder="Contoh: Trucking kapasitas 8 ton"
                    :disabled="saving"
                  />
                </div>
                <div class="sm:col-span-2">
                  <label :for="`item-qty-${index}`" class="admin-label">Qty</label>
                  <input
                    :id="`item-qty-${index}`"
                    v-model.number="item.qty"
                    type="number"
                    min="0"
                    step="any"
                    class="admin-input"
                    :disabled="saving"
                  />
                </div>
                <div class="sm:col-span-2">
                  <label :for="`item-unit-${index}`" class="admin-label">Satuan</label>
                  <input
                    :id="`item-unit-${index}`"
                    v-model="item.unit"
                    type="text"
                    class="admin-input"
                    maxlength="20"
                    placeholder="rit"
                    :disabled="saving"
                  />
                </div>
                <div class="sm:col-span-4">
                  <label :for="`item-price-${index}`" class="admin-label">Harga satuan (Rp)</label>
                  <input
                    :id="`item-price-${index}`"
                    v-model.number="item.unitPrice"
                    type="number"
                    min="0"
                    step="any"
                    class="admin-input"
                    placeholder="0"
                    :disabled="saving"
                  />
                </div>
                <div class="sm:col-span-4">
                  <span class="admin-label">Jumlah</span>
                  <div class="flex h-11 items-center justify-end rounded-xl border border-black/[0.08] bg-white px-3.5 text-[13px] font-extrabold text-ink">
                    {{ formatRupiah(itemAmount(item)) }}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <!-- Catatan -->
        <section class="admin-card p-5 sm:p-6">
          <h2 class="font-display text-[18px] font-extrabold tracking-[-0.03em] text-ink">Catatan &amp; Ketentuan</h2>
          <p class="mt-1 text-[12.5px] leading-relaxed text-ink-soft">
            Tampil di bagian bawah dokumen cetak, misalnya syarat pembayaran atau ketentuan harga.
          </p>
          <textarea
            id="doc-notes"
            v-model="form.notes"
            rows="3"
            class="admin-input mt-4 resize-y"
            maxlength="2000"
            placeholder="Contoh: Harga belum termasuk PPN. Pembayaran paling lambat 14 hari setelah invoice diterima."
            :disabled="saving"
          />
        </section>
      </div>

      <!-- Ringkasan -->
      <section class="admin-card p-5 sm:p-6 lg:sticky lg:top-6">
        <h2 class="font-display text-[18px] font-extrabold tracking-[-0.03em] text-ink">Ringkasan &amp; Total</h2>

        <div class="mt-4 flex items-center justify-between gap-3 text-[13px]">
          <span class="text-ink-soft">Subtotal ({{ form.items.length }} item)</span>
          <span class="font-extrabold text-ink">{{ formatRupiah(totals.subtotal) }}</span>
        </div>

        <div class="mt-4 grid grid-cols-2 gap-3">
          <div>
            <label for="doc-discount" class="admin-label">Diskon (Rp)</label>
            <input
              id="doc-discount"
              v-model.number="form.discount"
              type="number"
              min="0"
              step="any"
              class="admin-input"
              :disabled="saving"
            />
          </div>
          <div>
            <label for="doc-tax" class="admin-label">PPN (%)</label>
            <input
              id="doc-tax"
              v-model.number="form.taxPercent"
              type="number"
              min="0"
              max="100"
              step="any"
              class="admin-input"
              :disabled="saving"
            />
          </div>
        </div>

        <dl class="mt-3 space-y-2 text-[13px]">
          <div v-if="totals.discount > 0" class="flex items-center justify-between gap-3">
            <dt class="text-ink-soft">Diskon</dt>
            <dd class="font-bold text-[#b42318]">- {{ formatRupiah(totals.discount) }}</dd>
          </div>
          <div v-if="totals.taxPercent > 0" class="flex items-center justify-between gap-3">
            <dt class="text-ink-soft">PPN ({{ formatNumberId(totals.taxPercent, 2) }}%)</dt>
            <dd class="font-bold text-ink">{{ formatRupiah(totals.taxAmount) }}</dd>
          </div>
        </dl>

        <div class="mt-4 rounded-2xl bg-ink px-4 py-4 text-white">
          <p class="text-[10px] font-extrabold uppercase tracking-[0.18em] text-white/50">Total</p>
          <p class="mt-1.5 font-display text-[26px] font-extrabold leading-none tracking-[-0.04em]">
            {{ formatRupiah(totals.total) }}
          </p>
        </div>
        <p class="mt-3 text-[11.5px] italic leading-relaxed text-ink-soft">
          {{ isInvoice && form.status === 'sebagian' ? 'Terbilang (Sisa Tagihan):' : 'Terbilang:' }}
          {{ terbilangRupiah(isInvoice && form.status === 'sebagian' ? remaining : totals.total) }}
        </p>

        <template v-if="isInvoice">
          <div v-if="form.status === 'sebagian'" class="mt-4">
            <label for="doc-paid" class="admin-label">Jumlah dibayar / DP (Rp)</label>
            <input
              id="doc-paid"
              v-model.number="form.paidAmount"
              type="number"
              min="0"
              :max="totals.total"
              step="any"
              class="admin-input"
              :disabled="saving"
            />
            <p class="mt-1.5 text-[11.5px] text-ink-mute">
              Sisa tagihan: <span class="font-bold text-ink">{{ formatRupiah(remaining) }}</span>
            </p>
          </div>
          <p
            v-else-if="form.status === 'lunas'"
            class="mt-4 rounded-xl bg-[#e8f3e6] px-3.5 py-2.5 text-[12px] font-semibold leading-relaxed text-[#3f6b3a]"
          >
            Ditandai lunas — jumlah dibayar otomatis sebesar total tagihan.
          </p>
          <p
            v-else-if="form.status === 'belum_bayar'"
            class="mt-4 rounded-xl bg-[#f7faf7] px-3.5 py-2.5 text-[12px] font-semibold text-ink-soft"
          >
            Belum ada pembayaran yang dicatat.
          </p>
        </template>

        <p
          v-if="formError"
          class="mt-4 rounded-2xl border border-red-100 bg-red-50 px-4 py-3 text-[13px] font-semibold text-red-700"
          role="alert"
        >
          {{ formError }}
        </p>

        <button type="submit" class="admin-btn admin-btn--brand mt-4 w-full" :disabled="saving">
          <Save class="h-4 w-4" :stroke-width="2.2" />
          <span>{{ saving ? 'Menyimpan...' : isEdit ? 'Simpan Perubahan' : `Simpan ${config.label}` }}</span>
        </button>
        <p class="mt-3 text-center text-[11.5px] leading-relaxed text-ink-mute">
          {{
            isEdit
              ? 'Gunakan tombol Cetak / PDF di atas untuk mencetak atau menyimpan dokumen sebagai PDF.'
              : 'Setelah disimpan, Anda dapat mencetak PDF dan mengirim ringkasan via WhatsApp.'
          }}
        </p>
      </section>
    </form>

    <!-- Modal Tarik dari Muatan -->
    <AdminModal
      v-if="isInvoice"
      :open="loadPickerOpen"
      title="Tarik Data dari Muatan"
      description="Pilih satu atau beberapa muatan untuk otomatis dimasukkan ke item invoice (harga tagihan diisi manual)."
      size="lg"
      @close="loadPickerOpen = false"
    >
      <div class="mb-4 grid gap-3 sm:grid-cols-[170px_1fr_auto]">
        <input
          v-model="loadPickerMonth"
          type="month"
          class="admin-input !h-10 text-[13px]"
          title="Filter bulan muatan"
          @change="fetchLoadsForPicker"
        />
        <div class="relative">
          <Search class="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-mute" :stroke-width="2.2" />
          <input
            v-model="loadPickerSearch"
            type="search"
            class="admin-input !h-10 !pl-10 text-[13px]"
            placeholder="Cari tujuan, pemilik, supir, no. kontainer..."
            @keyup.enter="fetchLoadsForPicker"
          />
        </div>
        <button type="button" class="admin-btn admin-btn--soft !h-10" @click="fetchLoadsForPicker">
          Cari
        </button>
      </div>

      <div v-if="loadPickerLoading" class="py-10 text-center text-sm text-ink-soft">
        Memuat daftar muatan...
      </div>

      <div v-else-if="!loadPickerRows.length" class="rounded-2xl border border-dashed border-black/15 py-10 text-center">
        <p class="text-sm font-bold text-ink">Tidak ada muatan ditemukan.</p>
        <p class="mt-1 text-xs text-ink-soft">Ubah filter bulan atau kosongkan untuk melihat semua bulan.</p>
      </div>

      <div v-else class="overflow-hidden rounded-2xl border border-black/[0.08]">
        <div class="flex items-center justify-between border-b border-black/[0.06] bg-[#f8faf8] px-4 py-2.5 text-[12px]">
          <label class="inline-flex cursor-pointer items-center gap-2 font-bold text-ink">
            <input
              type="checkbox"
              class="h-4 w-4 rounded accent-brand"
              :checked="allPickerSelected"
              @change="toggleSelectAllPicker"
            />
            <span>Pilih semua ({{ loadPickerRows.length }})</span>
          </label>
          <span class="font-bold text-brand-dark">{{ loadPickerSelectedIds.length }} dipilih</span>
        </div>

        <div class="max-h-[340px] divide-y divide-black/[0.05] overflow-y-auto">
          <label
            v-for="row in loadPickerRows"
            :key="row.id"
            class="flex cursor-pointer items-start gap-3 px-4 py-3 transition hover:bg-[#fafcfa]"
            :class="loadPickerSelectedIds.includes(row.id) ? 'bg-brand-soft/30' : ''"
          >
            <input
              type="checkbox"
              class="mt-0.5 h-4 w-4 shrink-0 rounded accent-brand"
              :checked="loadPickerSelectedIds.includes(row.id)"
              @change="togglePickerLoad(row.id)"
            />
            <div class="min-w-0 flex-1">
              <div class="flex flex-wrap items-center gap-2">
                <span
                  class="inline-flex rounded-full px-2 py-0.5 text-[11px] font-extrabold"
                  :class="CONTAINER_SIZE_BADGE_CLASSES[row.containerSize]"
                >
                  {{ row.containerSize }}
                </span>
                <span class="text-[13px] font-extrabold text-ink">{{ row.destination }}</span>
                <span v-if="row.containerNo" class="text-[11.5px] font-semibold text-ink-soft">
                  #{{ row.containerNo }}
                </span>
              </div>
              <p class="mt-1 text-[11.5px] text-ink-soft">
                {{ formatDateId(row.loadDate) }} ({{ formatDayNameId(row.loadDate) }})
                · Supir: <strong class="text-ink">{{ row.driverName }}</strong>
                <span v-if="row.ownerName"> · Pemilik: <strong class="text-ink">{{ row.ownerName }}</strong></span>
              </p>
            </div>
          </label>
        </div>
      </div>

      <template #footer>
        <button type="button" class="admin-btn admin-btn--soft" @click="loadPickerOpen = false">
          Batal
        </button>
        <button
          type="button"
          class="admin-btn admin-btn--brand"
          :disabled="!loadPickerSelectedIds.length"
          @click="confirmInsertLoads"
        >
          <Plus class="h-4 w-4" :stroke-width="2.3" />
          <span>Masukkan {{ loadPickerSelectedIds.length }} Muatan</span>
        </button>
      </template>
    </AdminModal>
  </div>
</template>
