<script setup lang="ts">
import { ArrowLeft, Landmark, Printer } from 'lucide-vue-next'
import type { SiteSettings } from '#shared/content'
import {
  DOCUMENT_STATUS_LABELS,
  formatDateId,
  formatDateShort,
  formatNumberId,
  formatRupiah,
  terbilangRupiah,
  type DocumentRecord,
} from '#shared/documents'

definePageMeta({ layout: false, middleware: 'auth' })

const route = useRoute()
const id = computed(() => Number(route.params.id))

const { data, error } = await useFetch<{ document: DocumentRecord; settings: SiteSettings }>(
  () => `/api/admin/documents/${id.value}`,
  { key: computed(() => `cetak-${id.value}`), watch: [id] },
)

const doc = computed(() => data.value?.document ?? null)
const settings = computed(() => data.value?.settings ?? null)
const isInvoice = computed(() => doc.value?.type === 'invoice')

useHead({
  title: computed(() =>
    doc.value ? `${isInvoice.value ? 'Invoice' : 'Surat Penawaran'} ${doc.value.number} · TJMK` : 'Cetak Dokumen · TJMK',
  ),
})

const hasPrices = computed(() => (doc.value?.items ?? []).some((i) => (Number(i.unitPrice) || 0) > 0))
const itemAmount = (qty: number, price: number) => (Number(qty) || 0) * (Number(price) || 0)

const backTo = computed(() => (isInvoice.value ? '/admin/invoice' : '/admin/penawaran'))
const editTo = computed(() => (doc.value ? `${backTo.value}/${doc.value.id}` : backTo.value))

/** Varian warna pill status invoice (selalu terang agar terbaca di atas hero hijau). */
const statusPillClass = computed(() => {
  switch (doc.value?.status) {
    case 'lunas':
      return 'st-lunas'
    case 'sebagian':
      return 'st-sebagian'
    case 'belum_bayar':
      return 'st-belum'
    case 'batal':
      return 'st-batal'
    default:
      return 'st-batal'
  }
})

const outstanding = computed(() => Math.max((doc.value?.total ?? 0) - (doc.value?.paidAmount ?? 0), 0))
const hideStatus = ref(route.query.hideStatus === '1' || route.query.tanpaStatus === '1')

const printPage = () => {
  if (import.meta.client) window.print()
}

onMounted(() => {
  if (route.query.auto === '1' && doc.value) {
    window.setTimeout(printPage, 600)
  }
})
</script>

<template>
  <div class="cetak-page">
    <div class="cetak-toolbar">
      <NuxtLink :to="backTo" class="cetak-back">
        <ArrowLeft class="h-4 w-4" :stroke-width="2.2" />
        <span>Kembali</span>
      </NuxtLink>
      <div class="cetak-toolbar-actions">
        <label v-if="doc && isInvoice" class="cetak-toggle">
          <input v-model="hideStatus" type="checkbox" />
          <span>Tanpa Status</span>
        </label>
        <NuxtLink v-if="doc" :to="editTo" class="cetak-btn-ghost">Edit Dokumen</NuxtLink>
        <button v-if="doc" type="button" class="cetak-btn" @click="printPage">
          <Printer class="h-4 w-4" :stroke-width="2.2" />
          <span>Cetak / Simpan PDF</span>
        </button>
      </div>
    </div>

    <div v-if="error || !doc" class="cetak-error">
      <p><strong>Gagal memuat dokumen.</strong></p>
      <p>{{ id > 0 ? 'Dokumen tidak ditemukan atau sesi Anda telah berakhir.' : 'ID dokumen tidak valid.' }}</p>
      <NuxtLink :to="backTo" class="cetak-btn">Kembali ke daftar</NuxtLink>
    </div>

    <article v-else-if="settings" class="sheet">
      <!-- Watermark logo: di layar menempel di tengah lembar; saat cetak/PDF
           position:fixed membuatnya terulang di SETIAP halaman. Opacity sangat
           rendah dan selalu di bawah konten (z-index) sehingga tidak mengganggu teks. -->
      <div class="watermark" aria-hidden="true">
        <img src="/images/logo-tjmk.png" alt="" class="watermark-img" />
      </div>

      <div class="sheet-content">
        <!-- Kop surat -->
        <header class="kop">
          <img src="/images/logo-tjmk.png" alt="Logo TJMK" class="kop-logo" />
          <div class="kop-text">
            <h1>{{ settings.companyName.toUpperCase() }}</h1>
            <p v-if="settings.letterheadAddress" class="kop-address">{{ settings.letterheadAddress }}</p>
            <p v-if="settings.letterheadPhone || settings.letterheadEmail" class="kop-contact">
              <span v-if="settings.letterheadPhone">Telp/WhatsApp : {{ settings.letterheadPhone }}</span>
              <span v-if="settings.letterheadPhone && settings.letterheadEmail" class="kop-dot" aria-hidden="true">•</span>
              <span v-if="settings.letterheadEmail">Email : {{ settings.letterheadEmail }}</span>
            </p>
            <p v-if="settings.npwp" class="kop-meta">NPWP : {{ settings.npwp }}</p>
          </div>
        </header>

        <!-- ============ INVOICE ============ -->
        <template v-if="isInvoice">
          <section class="inv-hero">
            <div class="inv-hero-main">
              <p class="inv-eyebrow">Tagihan Jasa Trucking &amp; Logistik</p>
              <h2 class="inv-title">INVOICE</h2>
            </div>
            <div class="inv-hero-side">
              <span v-if="!hideStatus" class="status-pill" :class="statusPillClass">{{ DOCUMENT_STATUS_LABELS[doc.status] }}</span>
              <p class="inv-number">{{ doc.number }}</p>
              <p class="inv-date">{{ formatDateShort(doc.docDate) }}</p>
            </div>
          </section>

          <section class="inv-info">
            <div class="info-card">
              <p class="info-card-label">Ditagihkan Kepada</p>
              <p class="info-customer">
                <strong>{{ [doc.customerName, doc.customerAttn].filter(Boolean).join(' ') }}</strong>
              </p>
              <p v-if="doc.customerAddress" class="info-address">{{ doc.customerAddress }}</p>
              <p v-if="doc.customerPhone" class="info-sub">{{ doc.customerPhone }}</p>
            </div>
            <div class="info-card info-card--soft">
              <p class="info-card-label">Rincian Invoice</p>
              <dl class="info-rows">
                <div class="info-row">
                  <dt>No. Invoice</dt>
                  <dd>{{ doc.number }}</dd>
                </div>
                <div class="info-row">
                  <dt>Tanggal</dt>
                  <dd>{{ formatDateShort(doc.docDate) }}</dd>
                </div>
                <div v-if="doc.sourceQuotationNumber" class="info-row">
                  <dt>Ref. Penawaran</dt>
                  <dd>{{ doc.sourceQuotationNumber }}</dd>
                </div>
                <div v-if="!hideStatus" class="info-row">
                  <dt>Status</dt>
                  <dd>{{ DOCUMENT_STATUS_LABELS[doc.status] }}</dd>
                </div>
              </dl>
            </div>
          </section>

          <table class="doc-table">
            <thead>
              <tr>
                <th class="col-no">NO</th>
                <th class="col-date">TANGGAL</th>
                <th>NO. CONT.</th>
                <th>TUJUAN</th>
                <th class="col-amount">JUMLAH</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(item, i) in doc.items" :key="i">
                <td class="center"><span class="row-no">{{ i + 1 }}</span></td>
                <td class="center nowrap">{{ item.date ? formatDateId(item.date) : '' }}</td>
                <td class="center nowrap">{{ item.containerNo }}</td>
                <td>
                  {{ item.description }}
                  <span v-if="item.detail" class="block text-[11px] text-neutral-500">{{ item.detail }}</span>
                </td>
                <td class="right nowrap">{{ formatRupiah(itemAmount(item.qty, item.unitPrice)) }}</td>
              </tr>
            </tbody>
          </table>

          <div class="totals-wrap">
            <table class="totals-table">
              <tbody>
                <tr>
                  <td>Subtotal</td>
                  <td class="right">{{ formatRupiah(doc.subtotal) }}</td>
                </tr>
                <tr v-if="doc.discount > 0">
                  <td>Diskon</td>
                  <td class="right">- {{ formatRupiah(doc.discount) }}</td>
                </tr>
                <tr v-if="doc.taxPercent > 0">
                  <td>PPN ({{ formatNumberId(doc.taxPercent, 2) }}%)</td>
                  <td class="right">{{ formatRupiah(doc.taxAmount) }}</td>
                </tr>
                <tr class="total-row">
                  <td><strong>Total tagihan</strong></td>
                  <td class="right"><strong>{{ formatRupiah(doc.total) }}</strong></td>
                </tr>
                <template v-if="doc.status === 'sebagian' && doc.paidAmount > 0">
                  <tr>
                    <td>Sudah dibayar</td>
                    <td class="right">{{ formatRupiah(doc.paidAmount) }}</td>
                  </tr>
                  <tr class="outstanding-row">
                    <td><strong>Sisa tagihan</strong></td>
                    <td class="right"><strong>{{ formatRupiah(outstanding) }}</strong></td>
                  </tr>
                </template>
                <tr v-if="!hideStatus && doc.status === 'lunas'" class="paid-row">
                  <td colspan="2">✓ Invoice ini sudah lunas dibayar</td>
                </tr>
              </tbody>
            </table>
          </div>

          <p class="terbilang">
            <span class="terbilang-label">{{ doc.status === 'sebagian' ? 'Terbilang (Sisa Tagihan)' : 'Terbilang' }}</span>
            <em>{{ terbilangRupiah(doc.status === 'sebagian' ? outstanding : doc.total) }}</em>
          </p>

          <div v-if="settings.bankName || settings.bankAccountNumber" class="transfer-box">
            <span class="transfer-icon" aria-hidden="true">
              <Landmark class="h-5 w-5" :stroke-width="2" />
            </span>
            <div class="transfer-body">
              <p class="transfer-label">Pembayaran via Transfer Bank</p>
              <p class="transfer-value">
                <span v-if="settings.bankName">{{ settings.bankName }}</span>
                <span v-if="settings.bankAccountNumber" class="transfer-account">{{ settings.bankAccountNumber }}</span>
              </p>
              <p v-if="settings.bankAccountName" class="transfer-name">A.n. {{ settings.bankAccountName }}</p>
            </div>
          </div>

          <p v-if="doc.notes" class="doc-notes">{{ doc.notes }}</p>

          <div class="signature signature-right">
            <p>Hormat kami,</p>
            <p class="signature-company">{{ settings.companyName }}</p>
            <div class="signature-space">
              <AppStamp />
            </div>
            <p class="signature-name">{{ settings.signerName }}</p>
            <p v-if="settings.signerTitle" class="signature-title">{{ settings.signerTitle }}</p>
          </div>
        </template>

        <!-- ============ PENAWARAN ============ -->
        <template v-else>
          <p class="letter-city">{{ settings.city }}, {{ formatDateId(doc.docDate) }}</p>

          <table class="meta-table meta-narrow">
            <tbody>
              <tr>
                <td class="meta-label">Nomor</td>
                <td class="meta-colon">:</td>
                <td>{{ doc.number }}</td>
              </tr>
              <tr>
                <td class="meta-label">Lampiran</td>
                <td class="meta-colon">:</td>
                <td>-</td>
              </tr>
              <tr>
                <td class="meta-label">Hal</td>
                <td class="meta-colon">:</td>
                <td>{{ doc.subject || 'Surat Penawaran Jasa Trucking' }}</td>
              </tr>
            </tbody>
          </table>

          <div class="letter-to">
            <p>Kepada Yth.</p>
            <p v-if="doc.customerAttn">{{ doc.customerAttn }}</p>
            <p><strong>{{ doc.customerName }}</strong></p>
            <p v-if="doc.customerAddress">{{ doc.customerAddress }}</p>
            <p v-else>di Tempat</p>
          </div>

          <p class="letter salutation">Dengan hormat,</p>
          <p class="letter">{{ doc.intro }}</p>

          <table class="doc-table">
            <thead>
              <tr>
                <th class="col-no">No</th>
                <th>Uraian</th>
                <th>Keterangan</th>
                <th v-if="hasPrices" class="col-amount">Jumlah</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(item, i) in doc.items" :key="i">
                <td class="center">{{ i + 1 }}</td>
                <td>{{ item.description }}</td>
                <td>
                  {{ item.detail }}
                  <span v-if="hasPrices && item.unit" class="block text-[11px] text-neutral-500">
                    {{ formatNumberId(item.qty, 2) }} {{ item.unit }}
                  </span>
                </td>
                <td v-if="hasPrices" class="right">{{ formatRupiah(itemAmount(item.qty, item.unitPrice)) }}</td>
              </tr>
            </tbody>
          </table>

          <div v-if="doc.total > 0" class="totals-wrap">
            <table class="totals-table">
              <tbody>
                <tr>
                  <td>Subtotal</td>
                  <td class="right">{{ formatRupiah(doc.subtotal) }}</td>
                </tr>
                <tr v-if="doc.discount > 0">
                  <td>Diskon</td>
                  <td class="right">- {{ formatRupiah(doc.discount) }}</td>
                </tr>
                <tr v-if="doc.taxPercent > 0">
                  <td>PPN ({{ formatNumberId(doc.taxPercent, 2) }}%)</td>
                  <td class="right">{{ formatRupiah(doc.taxAmount) }}</td>
                </tr>
                <tr class="total-row">
                  <td><strong>Total penawaran</strong></td>
                  <td class="right"><strong>{{ formatRupiah(doc.total) }}</strong></td>
                </tr>
              </tbody>
            </table>
          </div>
          <p v-if="doc.total > 0" class="terbilang">
            <span class="terbilang-label">Terbilang</span>
            <em>{{ terbilangRupiah(doc.total) }}</em>
          </p>

          <p class="letter letter-after-table">{{ doc.closing }}</p>
          <p v-if="doc.notes" class="doc-notes">{{ doc.notes }}</p>

          <div class="signature">
            <p>Hormat kami,</p>
            <p class="signature-company">{{ settings.companyName }}</p>
            <div class="signature-space">
              <AppStamp />
            </div>
            <p class="signature-name">{{ settings.signerName }}</p>
            <p v-if="settings.signerTitle" class="signature-title">{{ settings.signerTitle }}</p>
          </div>
        </template>

        <footer class="sheet-foot">
          <span>{{ settings.companyName }}</span>
          <span v-if="settings.letterheadPhone"> • Telp/WA {{ settings.letterheadPhone }}</span>
          <span v-if="settings.letterheadEmail"> • {{ settings.letterheadEmail }}</span>
          <span v-if="settings.npwp"> • NPWP {{ settings.npwp }}</span>
        </footer>
      </div>
    </article>
  </div>
</template>

<style scoped>
.cetak-page {
  --brand: #009444;
  --brand-dark: #006b35;
  --brand-deep: #004225;
  --line: #d9e9de;
  --ink: #16211a;
  --muted: #5d6f61;
  min-height: 100vh;
  background:
    radial-gradient(900px 420px at 15% -5%, rgba(0, 148, 68, 0.22), transparent 60%),
    radial-gradient(700px 380px at 90% 0%, rgba(0, 107, 53, 0.16), transparent 55%),
    #dfe9e1;
  padding: 20px 16px 48px;
  font-family: 'Plus Jakarta Sans', system-ui, -apple-system, 'Segoe UI', sans-serif;
  color: var(--ink);
}
.cetak-toolbar {
  max-width: 210mm;
  margin: 0 auto 16px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}
.cetak-back {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  font-weight: 800;
  color: var(--brand-deep);
  text-decoration: none;
}
.cetak-toolbar-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
.cetak-toggle {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  height: 40px;
  padding: 0 14px;
  border-radius: 999px;
  border: 1px solid rgba(15, 31, 22, 0.12);
  background: #ffffff;
  color: var(--ink);
  font-size: 12.5px;
  font-weight: 700;
  cursor: pointer;
  user-select: none;
}
.cetak-toggle input {
  width: 14px;
  height: 14px;
  accent-color: var(--brand);
  cursor: pointer;
}
.cetak-btn {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  height: 40px;
  padding: 0 18px;
  border-radius: 999px;
  background: linear-gradient(135deg, #00793a, #009444);
  color: #fff;
  font: inherit;
  font-size: 13px;
  font-weight: 800;
  border: 0;
  cursor: pointer;
  text-decoration: none;
  box-shadow: 0 10px 24px -10px rgba(0, 107, 53, 0.55);
}
.cetak-btn-ghost {
  display: inline-flex;
  align-items: center;
  height: 40px;
  padding: 0 18px;
  border-radius: 999px;
  background: #fff;
  color: var(--brand-deep);
  font-size: 13px;
  font-weight: 800;
  text-decoration: none;
  border: 1px solid rgba(0, 66, 37, 0.16);
}
.cetak-error {
  max-width: 210mm;
  margin: 0 auto;
  background: #fff;
  border-radius: 12px;
  padding: 32px;
  display: grid;
  gap: 10px;
  justify-items: start;
}

/* ---------- Lembar A4 ---------- */
.sheet {
  position: relative;
  max-width: 210mm;
  margin: 0 auto;
  background: #fff;
  padding: 16mm 16mm 14mm;
  box-shadow: 0 24px 60px -24px rgba(0, 66, 37, 0.5);
  font-size: 13.5px;
  line-height: 1.55;
  font-variant-numeric: tabular-nums;
  -webkit-print-color-adjust: exact;
  print-color-adjust: exact;
}
.sheet::before {
  content: '';
  position: absolute;
  inset: 0 0 auto 0;
  height: 7px;
  background: linear-gradient(90deg, var(--brand-deep), var(--brand-dark) 45%, var(--brand) 75%, #35c168);
}
.sheet-content {
  position: relative;
  z-index: 1;
}

/* Watermark logo — tampilan layar: menempel di tengah lembar */
.watermark {
  position: absolute;
  top: 46%;
  left: 50%;
  transform: translate(-50%, -50%);
  width: min(62%, 430px);
  z-index: 0;
  pointer-events: none;
  user-select: none;
}
.watermark-img {
  display: block;
  width: 100%;
  height: auto;
  opacity: 0.08;
}

/* ---------- Kop surat ---------- */
.kop {
  display: flex;
  gap: 18px;
  align-items: center;
  border-bottom: 2.5px solid var(--brand-dark);
  padding-bottom: 13px;
  margin-bottom: 20px;
  position: relative;
}
.kop::after {
  content: '';
  position: absolute;
  left: 0;
  bottom: -7px;
  width: 132px;
  height: 3px;
  border-radius: 2px;
  background: var(--brand);
}
.kop-logo {
  height: 68px;
  width: auto;
  max-width: 190px;
  object-fit: contain;
  flex-shrink: 0;
}
.kop-text {
  border-left: 1px solid var(--line);
  padding-left: 18px;
  min-width: 0;
}
.kop-text h1 {
  font-size: 19px;
  font-weight: 800;
  letter-spacing: 0.02em;
  line-height: 1.25;
  color: var(--brand-deep);
  margin: 0 0 3px;
}
.kop-text p {
  margin: 0;
  font-size: 12px;
  line-height: 1.5;
  color: #3c4a3f;
}
.kop-contact {
  display: flex;
  flex-wrap: wrap;
  column-gap: 8px;
  align-items: baseline;
}
.kop-dot {
  color: var(--brand);
  font-weight: 800;
}
.kop-text p.kop-meta {
  color: var(--muted);
  font-size: 11.5px;
}

/* ---------- Hero invoice ---------- */
.inv-hero {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  flex-wrap: wrap;
  background: linear-gradient(120deg, var(--brand-deep) 0%, var(--brand-dark) 52%, var(--brand) 100%);
  color: #fff;
  border-radius: 14px;
  padding: 18px 22px;
  margin-bottom: 16px;
}
.inv-eyebrow {
  margin: 0 0 2px;
  font-size: 10.5px;
  font-weight: 700;
  letter-spacing: 0.22em;
  text-transform: uppercase;
  color: #a8e6c3;
}
.inv-title {
  margin: 0;
  font-size: 30px;
  font-weight: 800;
  letter-spacing: 0.24em;
  line-height: 1.1;
}
.inv-hero-side {
  text-align: right;
}
.status-pill {
  display: inline-block;
  padding: 4px 14px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 800;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  margin-bottom: 7px;
}
.st-lunas { background: #d9f7e6; color: #04602f; }
.st-sebagian { background: #fef3c7; color: #92400e; }
.st-belum { background: #ffe1e1; color: #9b1c1c; }
.st-batal { background: #e5e7eb; color: #4b5563; }
.inv-number {
  margin: 0;
  font-size: 15px;
  font-weight: 800;
  letter-spacing: 0.03em;
}
.inv-date {
  margin: 1px 0 0;
  font-size: 12px;
  color: #c9f0d8;
}

/* ---------- Kartu info invoice ---------- */
.inv-info {
  display: grid;
  grid-template-columns: 1.15fr 0.85fr;
  gap: 14px;
  margin-bottom: 16px;
}
.info-card {
  border: 1px solid var(--line);
  border-radius: 12px;
  padding: 14px 16px;
  background: #fff;
}
.info-card--soft { background: #f3f9f4; }
.info-card-label {
  margin: 0 0 8px;
  font-size: 10.5px;
  font-weight: 800;
  letter-spacing: 0.18em;
  text-transform: uppercase;
  color: var(--brand-dark);
}
.info-customer { margin: 0; font-size: 15.5px; }
.info-address { margin: 4px 0 0; font-size: 12.5px; color: #3c4a3f; }
.info-sub { margin: 3px 0 0; font-size: 12px; color: var(--muted); }
.info-rows { margin: 0; }
.info-row {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  padding: 4px 0;
  border-bottom: 1px dotted #cfe3d4;
}
.info-row:last-child { border-bottom: 0; padding-bottom: 0; }
.info-row dt {
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--muted);
  padding-top: 2px;
}
.info-row dd { margin: 0; font-size: 13px; font-weight: 800; color: var(--ink); text-align: right; }

/* ---------- Tabel dokumen ---------- */
.doc-table {
  width: 100%;
  border-collapse: separate;
  border-spacing: 0;
  margin-bottom: 14px;
}
.doc-table th,
.doc-table td {
  padding: 8px 10px;
  font-size: 13px;
  vertical-align: top;
  border-bottom: 1px solid #e3efe6;
  border-right: 1px solid #e3efe6;
}
.doc-table th:first-child,
.doc-table td:first-child { border-left: 1px solid #e3efe6; }
.doc-table thead th {
  border-top: 1px solid var(--brand-dark);
  border-bottom: 2px solid var(--brand);
  border-right-color: rgba(255, 255, 255, 0.18);
  background: linear-gradient(120deg, var(--brand-dark), var(--brand));
  color: #fff;
  font-weight: 800;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  font-size: 11.5px;
  text-align: center;
}
.doc-table thead th:first-child { border-top-left-radius: 10px; border-left: 1px solid var(--brand-dark); }
.doc-table thead th:last-child { border-top-right-radius: 10px; border-right: 1px solid var(--brand-dark); }
.doc-table tbody tr:nth-child(even) td { background: #f6faf7; }
.doc-table tbody tr:last-child td { border-bottom: 1px solid var(--line); }
.doc-table tbody tr:last-child td:first-child { border-bottom-left-radius: 10px; }
.doc-table tbody tr:last-child td:last-child { border-bottom-right-radius: 10px; }
.doc-table .center { text-align: center; }
.doc-table .right,
.right { text-align: right; }
.doc-table .nowrap { white-space: nowrap; }
.doc-table .col-no { width: 46px; }
.doc-table .col-date { width: 124px; }
.doc-table .col-amount { width: 164px; text-align: right; }
.row-no {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 22px;
  height: 22px;
  padding: 0 6px;
  border-radius: 999px;
  background: #e2f3e8;
  color: var(--brand-dark);
  font-size: 11.5px;
  font-weight: 800;
}

/* ---------- Total ---------- */
.totals-wrap { display: flex; justify-content: flex-end; margin-bottom: 14px; }
.totals-table {
  border-collapse: separate;
  border-spacing: 0;
  min-width: 300px;
  width: 300px;
}
.totals-table td {
  padding: 5px 12px;
  font-size: 13px;
  border-bottom: 1px solid #eef4ef;
}
.totals-table .total-row td {
  background: linear-gradient(120deg, var(--brand-dark), var(--brand));
  color: #fff;
  padding-top: 10px;
  padding-bottom: 10px;
  font-size: 14.5px;
  border-bottom: 0;
}
.totals-table .total-row td:first-child { border-top-left-radius: 9px; border-bottom-left-radius: 9px; }
.totals-table .total-row td:last-child { border-top-right-radius: 9px; border-bottom-right-radius: 9px; }
.totals-table .outstanding-row td {
  background: #fff7e6;
  color: #92400e;
  border-bottom: 1px solid #f3dfae;
}
.totals-table .paid-row td {
  text-align: center;
  background: #e9f9ef;
  color: #04602f;
  font-weight: 700;
  font-size: 12.5px;
  border-radius: 8px;
  padding: 8px 12px;
  border-bottom: 0;
}

/* ---------- Terbilang, transfer, catatan ---------- */
.terbilang {
  margin: 4px 0 16px;
  font-size: 13.5px;
  background: #f3f9f4;
  border-left: 4px solid var(--brand);
  border-radius: 0 10px 10px 0;
  padding: 10px 14px;
}
.terbilang-label {
  display: block;
  font-size: 10px;
  font-weight: 800;
  letter-spacing: 0.18em;
  text-transform: uppercase;
  color: var(--brand-dark);
  margin-bottom: 2px;
}
.terbilang em { font-style: italic; color: #26332a; }
.transfer-box {
  display: flex;
  gap: 14px;
  align-items: center;
  border: 1px solid #bfe3cd;
  border-radius: 12px;
  background: linear-gradient(120deg, #f2faf4, #e7f6ec);
  padding: 13px 16px;
  margin-bottom: 16px;
  max-width: 520px;
}
.transfer-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 44px;
  height: 44px;
  flex-shrink: 0;
  border-radius: 999px;
  background: linear-gradient(135deg, var(--brand-dark), var(--brand));
  color: #fff;
}
.transfer-body p { margin: 0; }
.transfer-label {
  font-size: 10.5px;
  font-weight: 800;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  color: var(--brand-dark);
}
.transfer-value { font-size: 16px; font-weight: 800; color: var(--ink); }
.transfer-account { letter-spacing: 0.06em; margin-left: 8px; }
.transfer-name { font-size: 12.5px; color: var(--muted); }
.doc-notes {
  white-space: pre-line;
  margin: 0 0 14px;
  font-size: 12.5px;
  color: #3c4a3f;
}

/* ---------- Meta penawaran & surat ---------- */
.meta-table {
  border-collapse: collapse;
  margin-bottom: 18px;
  width: 100%;
}
.meta-table td {
  padding: 2px 4px 2px 0;
  vertical-align: top;
  font-size: 13px;
}
.meta-narrow { width: auto; }
.meta-label {
  font-weight: 800;
  white-space: nowrap;
  color: var(--brand-deep);
}
.meta-label-right { text-align: right; padding-left: 24px; }
.meta-colon { width: 14px; text-align: center; color: var(--muted); }
.meta-value-right { text-align: right; font-weight: 800; }
.doc-title {
  text-align: center;
  font-size: 22px;
  font-weight: 800;
  letter-spacing: 0.18em;
  color: var(--brand-deep);
  margin: 2px 0 20px;
}
.doc-title::after {
  content: '';
  display: block;
  width: 52px;
  height: 3px;
  background: var(--brand);
  border-radius: 2px;
  margin: 8px auto 0;
}
.letter-city { text-align: right; margin: 0 0 16px; color: #3c4a3f; }
.letter-to { margin: 16px 0 18px; }
.letter-to p { margin: 0; }
.letter { margin: 0 0 12px; text-align: justify; }
.letter.salutation { margin-bottom: 6px; }
.letter-after-table { margin-top: 18px; }

/* ---------- Tanda tangan & kaki lembar ---------- */
.signature { margin-top: 28px; }
.signature-right { margin-left: auto; width: 280px; }
.signature p { margin: 0; }
.signature-company { font-weight: 800; color: var(--brand-deep); }
.signature-space { height: 72px; }
.signature-name {
  font-weight: 800;
  color: var(--ink);
  text-decoration: underline;
  text-decoration-color: var(--brand);
  text-underline-offset: 4px;
}
.signature-title { font-size: 12.5px; color: var(--muted); }
.sheet-foot {
  margin-top: 26px;
  padding-top: 10px;
  border-top: 1px solid var(--line);
  text-align: center;
  font-size: 10.5px;
  color: var(--muted);
}

@media print {
  .cetak-page { background: #fff; padding: 0; }
  .cetak-toolbar, .cetak-error { display: none !important; }
  .sheet { box-shadow: none; max-width: none; padding: 0; }
  .sheet::before { display: none; }

  /* Kunci watermark di tiap halaman cetak/PDF: fixed = terulang per halaman */
  .watermark {
    position: fixed;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
    width: 62%;
  }
  .watermark-img { opacity: 0.07; }

  /* Header tabel berulang di halaman berikutnya; baris tidak terpotong */
  .doc-table thead { display: table-header-group; }
  .doc-table tr, .totals-table tr, .inv-hero, .inv-info, .transfer-box { break-inside: avoid; }

  @page { size: A4; margin: 14mm 16mm; }
}
</style>
