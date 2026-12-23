<script setup lang="ts">
import { ArrowLeft, Printer } from 'lucide-vue-next'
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

onMounted(() => {
  if (route.query.auto === '1' && doc.value) {
    window.setTimeout(() => window.print(), 600)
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
        <NuxtLink v-if="doc" :to="editTo" class="cetak-btn-ghost">Edit Dokumen</NuxtLink>
        <button v-if="doc" type="button" class="cetak-btn" @click="() => window.print()">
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
      <!-- Kop surat -->
      <header class="kop">
        <img src="/images/logo-tjmk.png" alt="Logo TJMK" class="kop-logo" />
        <div class="kop-text">
          <h1>{{ settings.companyName.toUpperCase() }}</h1>
          <p v-if="settings.letterheadAddress">{{ settings.letterheadAddress }}</p>
          <p>
            <span v-if="settings.letterheadPhone">Telp/Whatsapp : {{ settings.letterheadPhone }}</span>
            <span v-if="settings.letterheadEmail" class="kop-sep">Email : {{ settings.letterheadEmail }}</span>
          </p>
          <p v-if="settings.npwp">NPWP : {{ settings.npwp }}</p>
        </div>
      </header>

      <!-- ============ INVOICE ============ -->
      <template v-if="isInvoice">
        <h2 class="doc-title">INVOICE</h2>

        <table class="meta-table">
          <tbody>
            <tr>
              <td class="meta-label">Kepada</td>
              <td class="meta-colon">:</td>
              <td>
                <strong>{{ [doc.customerName, doc.customerAttn].filter(Boolean).join(' ') }}</strong>
                <span v-if="doc.customerAddress" class="block normal-case">{{ doc.customerAddress }}</span>
              </td>
              <td class="meta-label meta-label-right">No</td>
              <td class="meta-colon">:</td>
              <td class="meta-value-right">{{ doc.number }}</td>
            </tr>
            <tr>
              <td />
              <td />
              <td />
              <td class="meta-label meta-label-right">Tanggal</td>
              <td class="meta-colon">:</td>
              <td class="meta-value-right">{{ formatDateShort(doc.docDate) }}</td>
            </tr>
            <tr v-if="doc.sourceQuotationNumber">
              <td />
              <td />
              <td />
              <td class="meta-label meta-label-right">Status</td>
              <td class="meta-colon">:</td>
              <td class="meta-value-right">{{ DOCUMENT_STATUS_LABELS[doc.status] }}</td>
            </tr>
          </tbody>
        </table>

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
              <td class="center">{{ i + 1 }}</td>
              <td class="center">{{ item.date ? formatDateId(item.date) : '' }}</td>
              <td class="center">{{ item.containerNo }}</td>
              <td>
                {{ item.description }}
                <span v-if="item.detail" class="block text-[11px] text-neutral-500">{{ item.detail }}</span>
              </td>
              <td class="right">{{ formatRupiah(itemAmount(item.qty, item.unitPrice)) }}</td>
            </tr>
          </tbody>
        </table>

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
              <td><strong>Total</strong></td>
              <td class="right"><strong>{{ formatRupiah(doc.total) }}</strong></td>
            </tr>
            <tr v-if="doc.status === 'sebagian' && doc.paidAmount > 0">
              <td>Dibayar</td>
              <td class="right">{{ formatRupiah(doc.paidAmount) }}</td>
            </tr>
            <tr v-if="doc.status === 'sebagian' && doc.paidAmount > 0">
              <td>Sisa tagihan</td>
              <td class="right"><strong>{{ formatRupiah(Math.max(doc.total - doc.paidAmount, 0)) }}</strong></td>
            </tr>
          </tbody>
        </table>

        <p class="terbilang">Terbilang : <em>{{ terbilangRupiah(doc.total) }}</em></p>

        <div v-if="settings.bankName || settings.bankAccountNumber" class="transfer-box">
          <p>
            Transfer : Bank {{ settings.bankName }}
            <template v-if="settings.bankAccountNumber"> Rek.No. {{ settings.bankAccountNumber }}</template>
            <template v-if="settings.bankAccountName"> A/n. {{ settings.bankAccountName }}</template>
          </p>
        </div>

        <p v-if="doc.notes" class="doc-notes">{{ doc.notes }}</p>
        <p v-if="doc.sourceQuotationNumber" class="doc-notes">Berdasarkan penawaran No. {{ doc.sourceQuotationNumber }}.</p>

        <div class="signature signature-right">
          <p>Hormat kami,</p>
          <p class="signature-company">{{ settings.companyName }}</p>
          <div class="signature-space" />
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

        <table v-if="doc.total > 0" class="totals-table">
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
        <p v-if="doc.total > 0" class="terbilang">Terbilang : <em>{{ terbilangRupiah(doc.total) }}</em></p>

        <p class="letter letter-after-table">{{ doc.closing }}</p>
        <p v-if="doc.notes" class="doc-notes">{{ doc.notes }}</p>

        <div class="signature">
          <p>Hormat kami,</p>
          <p class="signature-company">{{ settings.companyName }}</p>
          <div class="signature-space" />
          <p class="signature-name">{{ settings.signerName }}</p>
          <p v-if="settings.signerTitle" class="signature-title">{{ settings.signerTitle }}</p>
        </div>
      </template>
    </article>
  </div>
</template>

<style scoped>
.cetak-page {
  min-height: 100vh;
  background: #e7e1d6;
  padding: 20px 16px 48px;
  font-family: 'Times New Roman', Times, serif;
  color: #171511;
}
.cetak-toolbar {
  max-width: 210mm;
  margin: 0 auto 16px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  font-family: 'Plus Jakarta Sans', system-ui, sans-serif;
}
.cetak-back {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  font-weight: 800;
  color: #171511;
  text-decoration: none;
}
.cetak-toolbar-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
.cetak-btn {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  height: 40px;
  padding: 0 18px;
  border-radius: 999px;
  background: #171511;
  color: #fff;
  font-size: 13px;
  font-weight: 800;
  border: 0;
  cursor: pointer;
  text-decoration: none;
}
.cetak-btn-ghost {
  display: inline-flex;
  align-items: center;
  height: 40px;
  padding: 0 18px;
  border-radius: 999px;
  background: #fff;
  color: #171511;
  font-size: 13px;
  font-weight: 800;
  text-decoration: none;
  border: 1px solid rgba(0, 0, 0, 0.08);
}
.cetak-error {
  max-width: 210mm;
  margin: 0 auto;
  background: #fff;
  border-radius: 12px;
  padding: 32px;
  font-family: 'Plus Jakarta Sans', system-ui, sans-serif;
  display: grid;
  gap: 10px;
  justify-items: start;
}
.sheet {
  max-width: 210mm;
  margin: 0 auto;
  background: #fff;
  padding: 14mm 16mm 16mm;
  box-shadow: 0 24px 60px -24px rgba(23, 21, 17, 0.45);
  font-size: 13.5px;
  line-height: 1.5;
}
.kop {
  display: flex;
  gap: 16px;
  align-items: flex-start;
  border-bottom: 3px double #171511;
  padding-bottom: 12px;
  margin-bottom: 20px;
}
.kop-logo {
  height: 64px;
  width: auto;
  object-fit: contain;
}
.kop-text h1 {
  font-size: 21px;
  font-weight: 700;
  letter-spacing: 0.02em;
  margin: 0 0 4px;
  font-family: 'Times New Roman', Times, serif;
}
.kop-text p {
  margin: 0;
  font-size: 12px;
}
.kop-sep {
  margin-left: 12px;
}
.doc-title {
  text-align: center;
  font-size: 22px;
  font-weight: 700;
  letter-spacing: 0.18em;
  margin: 4px 0 18px;
  font-family: 'Times New Roman', Times, serif;
}
.meta-table {
  border-collapse: collapse;
  margin-bottom: 18px;
  width: 100%;
}
.meta-table td {
  padding: 1px 4px 1px 0;
  vertical-align: top;
  font-size: 13.5px;
  text-transform: uppercase;
}
.meta-narrow {
  width: auto;
}
.meta-label {
  font-weight: 700;
  white-space: nowrap;
}
.meta-label-right {
  text-align: right;
  padding-left: 24px;
}
.meta-colon {
  width: 14px;
  text-align: center;
}
.meta-value-right {
  text-align: right;
  font-weight: 700;
}
.doc-table {
  width: 100%;
  border-collapse: collapse;
  margin-bottom: 14px;
}
.doc-table th,
.doc-table td {
  border: 1px solid #171511;
  padding: 6px 8px;
  font-size: 13px;
  vertical-align: top;
}
.doc-table th {
  font-weight: 700;
  text-transform: uppercase;
  font-size: 12px;
  background: #f4f0e9;
}
.doc-table .center { text-align: center; }
.doc-table .right,
.right { text-align: right; }
.doc-table .col-no { width: 44px; text-align: center; }
.doc-table .col-date { width: 120px; }
.doc-table .col-amount { width: 160px; text-align: right; }
.totals-table {
  margin-left: auto;
  border-collapse: collapse;
  min-width: 280px;
  margin-bottom: 14px;
}
.totals-table td {
  padding: 2px 8px;
  font-size: 13px;
}
.totals-table .total-row td {
  border-top: 1px solid #171511;
  border-bottom: 3px double #171511;
  padding-top: 6px;
  padding-bottom: 6px;
}
.terbilang {
  margin: 6px 0 16px;
  font-size: 13.5px;
}
.transfer-box {
  border: 1px solid #171511;
  padding: 10px 14px;
  margin-bottom: 16px;
  max-width: 480px;
}
.transfer-box p { margin: 0; font-weight: 700; }
.doc-notes {
  white-space: pre-line;
  margin: 0 0 14px;
  font-size: 12.5px;
}
.letter-city {
  text-align: right;
  margin: 0 0 16px;
}
.letter-to { margin: 16px 0 18px; }
.letter-to p { margin: 0; }
.letter { margin: 0 0 12px; text-align: justify; }
.letter.salutation { margin-bottom: 6px; }
.letter-after-table { margin-top: 18px; }
.signature { margin-top: 28px; }
.signature-right { margin-left: auto; width: 280px; }
.signature p { margin: 0; }
.signature-company { font-weight: 700; }
.signature-space { height: 72px; }
.signature-name { font-weight: 700; text-decoration: underline; }
.signature-title { font-size: 12.5px; }

@media print {
  .cetak-page { background: #fff; padding: 0; }
  .cetak-toolbar, .cetak-error { display: none !important; }
  .sheet { box-shadow: none; max-width: none; padding: 0; }
  @page { size: A4; margin: 14mm 16mm; }
}
</style>
