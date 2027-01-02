<script setup lang="ts">
import { ArrowLeft, Printer } from 'lucide-vue-next'
import type { SiteSettings } from '#shared/content'
import { formatDateId, formatDateShort, formatRupiah, todayIso } from '#shared/documents'
import { formatDayNameId } from '#shared/loads'

definePageMeta({ layout: false, middleware: 'auth' })

interface SummaryReportResponse {
  period: {
    dateFrom: string
    dateTo: string
    label: string
  }
  settings: SiteSettings
  summary: {
    invoiceCount: number
    totalBilled: number
    totalPaid: number
    vehicleExpenseCount: number
    vehicleExpenseTotal: number
    loadCount: number
    driverSalaryCount: number
    driverGrossSalaryTotal?: number
    driverLoanCount?: number
    driverLoanTotal?: number
    driverSalaryTotal: number
    totalExpense: number
    profit: number
    profitBilled: number
  }
  expenseByCategory: Array<{ category: string; label: string; count: number; total: number }>
  invoices: Array<{
    id: number
    number: string
    docDate: string
    customerName: string
    status: string
    total: number
    paidAmount: number
  }>
  expenses: Array<{
    id: number
    expenseDate: string
    vehiclePlateNumber: string
    categoryLabel: string
    description: string
    amount: number
  }>
  loads: Array<{
    id: number
    loadDate: string
    driverName: string
    containerSize: string
    destination: string
    driverFee: number
  }>
}

const route = useRoute()

const queryParams = computed(() => {
  const params: Record<string, string> = {}
  if (typeof route.query.dateFrom === 'string' && route.query.dateFrom) params.dateFrom = route.query.dateFrom
  if (typeof route.query.dateTo === 'string' && route.query.dateTo) params.dateTo = route.query.dateTo
  return params
})

const { data, error } = await useFetch<SummaryReportResponse>('/api/admin/summary-report', {
  key: 'cetak-laporan-ringkasan',
  query: queryParams,
})

const report = computed(() => data.value ?? null)
const settings = computed(() => report.value?.settings ?? null)
const printedDate = formatDateId(todayIso())

const printPage = () => {
  if (import.meta.client) window.print()
}

useHead({
  title: computed(() =>
    report.value
      ? `Laporan Ringkasan ${report.value.period.label} · TJMK`
      : 'Laporan Ringkasan · TJMK',
  ),
})
</script>

<template>
  <div class="cetak-page">
    <div class="cetak-toolbar">
      <NuxtLink to="/admin" class="cetak-back">
        <ArrowLeft class="h-4 w-4" :stroke-width="2.2" />
        <span>Kembali ke Dashboard</span>
      </NuxtLink>
      <div class="cetak-toolbar-actions">
        <button v-if="report" type="button" class="cetak-btn" @click="printPage">
          <Printer class="h-4 w-4" :stroke-width="2.2" />
          <span>Cetak / Simpan PDF</span>
        </button>
      </div>
    </div>

    <div v-if="error || !report || !settings" class="cetak-error">
      <p><strong>Gagal memuat laporan ringkasan.</strong></p>
      <p>Pastikan sesi admin masih aktif lalu coba kembali.</p>
      <NuxtLink to="/admin" class="cetak-btn">Kembali</NuxtLink>
    </div>

    <article v-else class="sheet">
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

        <!-- Hero -->
        <section class="rep-hero">
          <div>
            <p class="rep-eyebrow">Ringkasan Arus Kas &amp; Operasional</p>
            <h2 class="rep-title">LAPORAN RINGKASAN</h2>
          </div>
          <div class="rep-hero-side">
            <p class="rep-period">{{ report.period.label }}</p>
            <p class="rep-meta">Dicetak: {{ printedDate }}</p>
          </div>
        </section>

        <!-- KPI -->
        <section class="kpi-grid">
          <div class="kpi-card">
            <p class="kpi-label">Pendapatan Diterima</p>
            <p class="kpi-value">{{ formatRupiah(report.summary.totalPaid) }}</p>
            <p class="kpi-sub">{{ report.summary.invoiceCount }} invoice · Tagihan {{ formatRupiah(report.summary.totalBilled) }}</p>
          </div>
          <div class="kpi-card">
            <p class="kpi-label">Pengeluaran Armada</p>
            <p class="kpi-value">{{ formatRupiah(report.summary.vehicleExpenseTotal) }}</p>
            <p class="kpi-sub">{{ report.summary.vehicleExpenseCount }} transaksi</p>
          </div>
          <div class="kpi-card">
            <p class="kpi-label">Gaji Supir (Bersih)</p>
            <p class="kpi-value">{{ formatRupiah(report.summary.driverSalaryTotal) }}</p>
            <p class="kpi-sub">
              <template v-if="(report.summary.driverLoanTotal ?? 0) > 0">
                Red {{ formatRupiah(report.summary.driverGrossSalaryTotal ?? 0) }} − Pinj {{ formatRupiah(report.summary.driverLoanTotal ?? 0) }}
              </template>
              <template v-else>{{ report.summary.loadCount }} muatan</template>
            </p>
          </div>
          <div class="kpi-card" :class="report.summary.profit >= 0 ? 'kpi-card--green' : 'kpi-card--red'">
            <p class="kpi-label">Laba Bersih</p>
            <p class="kpi-value">{{ formatRupiah(report.summary.profit) }}</p>
            <p class="kpi-sub">Total keluar: {{ formatRupiah(report.summary.totalExpense) }}</p>
          </div>
        </section>

        <!-- Komposisi Pengeluaran -->
        <section v-if="report.expenseByCategory.length" class="section-block">
          <h3 class="section-title">Komposisi Pengeluaran (Armada + Gaji Supir)</h3>
          <table class="doc-table">
            <thead>
              <tr>
                <th>Kategori</th>
                <th class="col-count">Jumlah</th>
                <th class="col-money">Total</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="cat in report.expenseByCategory" :key="cat.category">
                <td><strong>{{ cat.label }}</strong></td>
                <td class="center">{{ cat.count }}</td>
                <td class="right nowrap">{{ formatRupiah(cat.total) }}</td>
              </tr>
            </tbody>
            <tfoot>
              <tr class="total-row">
                <td colspan="2" class="right">TOTAL PENGELUARAN</td>
                <td class="right nowrap">{{ formatRupiah(report.summary.totalExpense) }}</td>
              </tr>
            </tfoot>
          </table>
        </section>

        <!-- Ringkasan Invoice -->
        <section v-if="report.invoices.length" class="section-block">
          <h3 class="section-title">Rincian Invoice ({{ report.invoices.length }})</h3>
          <table class="doc-table">
            <thead>
              <tr>
                <th class="col-no">No</th>
                <th class="col-date">Tanggal</th>
                <th>No. Invoice &amp; Pelanggan</th>
                <th class="col-money">Tagihan</th>
                <th class="col-money">Diterima</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(inv, idx) in report.invoices" :key="inv.id">
                <td class="center">{{ idx + 1 }}</td>
                <td class="center nowrap">{{ formatDateShort(inv.docDate) }}</td>
                <td><strong>{{ inv.number }}</strong> — {{ inv.customerName }}</td>
                <td class="right nowrap">{{ formatRupiah(inv.total) }}</td>
                <td class="right nowrap">{{ formatRupiah(inv.paidAmount) }}</td>
              </tr>
            </tbody>
            <tfoot>
              <tr class="total-row">
                <td colspan="3" class="right">TOTAL INVOICE</td>
                <td class="right nowrap">{{ formatRupiah(report.summary.totalBilled) }}</td>
                <td class="right nowrap">{{ formatRupiah(report.summary.totalPaid) }}</td>
              </tr>
            </tfoot>
          </table>
        </section>

        <!-- Rincian Gaji Supir -->
        <section v-if="report.loads.length" class="section-block">
          <h3 class="section-title">Rincian Gaji Supir / Muatan ({{ report.loads.length }})</h3>
          <table class="doc-table">
            <thead>
              <tr>
                <th class="col-no">No</th>
                <th class="col-date">Tanggal</th>
                <th>Supir</th>
                <th class="col-size">Feet</th>
                <th>Tujuan</th>
                <th class="col-money">Biaya Supir</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(load, idx) in report.loads" :key="load.id">
                <td class="center">{{ idx + 1 }}</td>
                <td class="center nowrap">
                  {{ formatDateShort(load.loadDate) }}
                  <span class="sub-muted">({{ formatDayNameId(load.loadDate) }})</span>
                </td>
                <td><strong>{{ load.driverName }}</strong></td>
                <td class="center">{{ load.containerSize }}</td>
                <td>{{ load.destination }}</td>
                <td class="right nowrap">{{ formatRupiah(load.driverFee) }}</td>
              </tr>
            </tbody>
            <tfoot>
              <tr v-if="(report.summary.driverLoanTotal ?? 0) > 0">
                <td colspan="5" class="right">Total Red (Kotor)</td>
                <td class="right nowrap">{{ formatRupiah(report.summary.driverGrossSalaryTotal ?? 0) }}</td>
              </tr>
              <tr v-if="(report.summary.driverLoanTotal ?? 0) > 0">
                <td colspan="5" class="right">Potongan Pinjaman Supir ({{ report.summary.driverLoanCount ?? 0 }} catatan)</td>
                <td class="right nowrap">- {{ formatRupiah(report.summary.driverLoanTotal ?? 0) }}</td>
              </tr>
              <tr class="total-row">
                <td colspan="5" class="right">TOTAL GAJI SUPIR (SETELAH PINJAMAN)</td>
                <td class="right nowrap">{{ formatRupiah(report.summary.driverSalaryTotal) }}</td>
              </tr>
            </tfoot>
          </table>
        </section>

        <!-- Tanda Tangan -->
        <div class="signature signature-right">
          <p>{{ settings.city ? `${settings.city}, ` : '' }}{{ printedDate }}</p>
          <p class="signature-company">{{ settings.companyName }}</p>
          <div class="signature-space">
            <AppStamp />
          </div>
          <p class="signature-name">{{ settings.signerName }}</p>
          <p v-if="settings.signerTitle" class="signature-title">{{ settings.signerTitle }}</p>
        </div>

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
  min-height: 100vh;
  background: #ebe7df;
  padding: 20px 16px 48px;
  color: #16221b;
  font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
}

.cetak-toolbar {
  max-width: 210mm;
  margin: 0 auto 16px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.cetak-back,
.cetak-btn {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  border-radius: 9999px;
  padding: 10px 18px;
  font-size: 13px;
  font-weight: 700;
  text-decoration: none;
  cursor: pointer;
  border: 0;
}

.cetak-back { background: #fff; color: #16221b; box-shadow: 0 2px 10px rgba(0, 0, 0, 0.08); }
.cetak-btn { background: #009444; color: #fff; box-shadow: 0 6px 18px rgba(0, 148, 68, 0.35); }
.cetak-error { max-width: 520px; margin: 80px auto; background: #fff; padding: 32px; border-radius: 20px; text-align: center; }

.sheet {
  position: relative;
  width: 210mm;
  min-height: 297mm;
  margin: 0 auto;
  background: #fff;
  padding: 14mm 16mm;
  box-shadow: 0 18px 60px rgba(0, 0, 0, 0.14);
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

.watermark { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; pointer-events: none; z-index: 0; }
.watermark-img { width: 110mm; opacity: 0.045; filter: grayscale(100%); }
.sheet-content { position: relative; z-index: 1; display: flex; flex-direction: column; flex: 1; }

.kop { display: flex; align-items: center; gap: 16px; padding-bottom: 12px; border-bottom: 3px solid #009444; }
.kop-logo { width: 64px; height: 64px; object-fit: contain; flex-shrink: 0; }
.kop-text h1 { margin: 0; font-size: 18px; font-weight: 800; color: #0f1f16; }
.kop-address, .kop-contact, .kop-meta { margin: 3px 0 0; font-size: 10.5px; color: #3f4d44; line-height: 1.4; }
.kop-dot { margin: 0 6px; }

.rep-hero {
  margin-top: 16px;
  padding: 14px 18px;
  border-radius: 12px;
  background: linear-gradient(135deg, #0f1f16 0%, #153523 100%);
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
}
.rep-eyebrow { margin: 0; font-size: 9.5px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.15em; color: #5ce193; }
.rep-title { margin: 4px 0 0; font-size: 21px; font-weight: 800; letter-spacing: -0.02em; }
.rep-hero-side { text-align: right; }
.rep-period { margin: 0; font-size: 13px; font-weight: 800; }
.rep-meta { margin: 3px 0 0; font-size: 10.5px; color: rgba(255, 255, 255, 0.78); }

.kpi-grid { margin-top: 14px; display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 10px; }
.kpi-card { border: 1px solid #e3e8e4; border-radius: 10px; padding: 10px 12px; background: #fafcfa; }
.kpi-card--green { background: #edf9f1; border-color: #b7e4c7; }
.kpi-card--red { background: #fef3f2; border-color: #fecdca; }
.kpi-label { margin: 0; font-size: 9.5px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; color: #536358; }
.kpi-value { margin: 4px 0 0; font-size: 14px; font-weight: 800; color: #0f1f16; }
.kpi-sub { margin: 2px 0 0; font-size: 9.5px; color: #617066; }

.section-block { margin-top: 16px; }
.section-title { margin: 0 0 8px; font-size: 11.5px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.08em; color: #007033; }

.doc-table { width: 100%; border-collapse: collapse; font-size: 11px; }
.doc-table th, .doc-table td { border: 1px solid #d9e1db; padding: 7px 9px; vertical-align: top; }
.doc-table thead th { background: #0f1f16; color: #fff; font-size: 9.5px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; text-align: left; }
.col-no { width: 32px; text-align: center; }
.col-date { width: 92px; text-align: center; }
.col-size { width: 52px; text-align: center; }
.col-count { width: 64px; text-align: center; }
.col-money { width: 112px; text-align: right; }
.center { text-align: center; }
.right { text-align: right; }
.nowrap { white-space: nowrap; }
.sub-muted { color: #617066; font-size: 9.5px; }
.total-row td { background: #edf9f1; font-size: 11.5px; font-weight: 800; border-top: 2px solid #009444; }

.signature { margin-top: 24px; break-inside: avoid; }
.signature-right { margin-left: auto; width: 240px; }
.signature p { margin: 0; font-size: 11.5px; }
.signature-company { font-weight: 800; color: #007033; }
.signature-space { position: relative; height: 60px; }
.signature-name { font-weight: 800; text-decoration: underline; text-decoration-color: #009444; text-underline-offset: 4px; }
.signature-title { font-size: 10.5px; color: #617066; }

.sheet-foot { margin-top: auto; padding-top: 12px; border-top: 1px solid #dfe5e0; text-align: center; font-size: 9.5px; color: #617066; }

@media print {
  @page { size: A4 portrait; margin: 0; }
  .cetak-page { background: #fff; padding: 0; }
  .cetak-toolbar { display: none !important; }
  .sheet { box-shadow: none; margin: 0; width: 210mm; min-height: 297mm; }
}
</style>
