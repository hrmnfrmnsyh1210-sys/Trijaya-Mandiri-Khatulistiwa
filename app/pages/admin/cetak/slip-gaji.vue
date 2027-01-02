<script setup lang="ts">
import { ArrowLeft, Printer } from 'lucide-vue-next'
import type { SiteSettings } from '#shared/content'
import { formatDateId, formatDateShort, formatRupiah, todayIso } from '#shared/documents'
import {
  formatDayNameId,
  LOAD_PAYMENT_STATUS_LABELS,
  type DriverLoadRecord,
  type DriverLoanRecord,
  type DriverSlipSummary,
} from '#shared/loads'

definePageMeta({ layout: false, middleware: 'auth' })

interface SlipResponse {
  driverName: string
  periodLabel: string
  settings: SiteSettings
  summary: {
    totalTrips: number
    count20: number
    count40: number
    count45: number
    totalFee: number
    totalLoan: number
    netAmount: number
    unpaidFee: number
    paidFee: number
  }
  items: DriverLoadRecord[]
  loans: DriverLoanRecord[]
  byDriver: DriverSlipSummary[]
}

const route = useRoute()

const queryParams = computed(() => {
  const params: Record<string, string> = {}
  if (typeof route.query.driver === 'string' && route.query.driver) params.driver = route.query.driver
  if (typeof route.query.month === 'string' && route.query.month) params.month = route.query.month
  if (typeof route.query.dateFrom === 'string' && route.query.dateFrom) params.dateFrom = route.query.dateFrom
  if (typeof route.query.dateTo === 'string' && route.query.dateTo) params.dateTo = route.query.dateTo
  if (typeof route.query.status === 'string' && route.query.status) params.status = route.query.status
  return params
})

const { data, error } = await useFetch<SlipResponse>('/api/admin/loads/slip', {
  key: 'cetak-slip-gaji',
  query: queryParams,
})

const slip = computed(() => data.value ?? null)
const loans = computed(() => slip.value?.loans ?? [])
const byDriver = computed(() => slip.value?.byDriver ?? [])
const settings = computed(() => slip.value?.settings ?? null)
const showDriverColumn = computed(() => !route.query.driver)
const printedDate = formatDateId(todayIso())

const backTo = computed(() => {
  const params = new URLSearchParams(queryParams.value)
  return `/admin/muatan/slip?${params.toString()}`
})

const printPage = () => {
  if (import.meta.client) window.print()
}

useHead({
  title: computed(() =>
    slip.value
      ? `Slip Gaji ${slip.value.driverName} — ${slip.value.periodLabel} · TJMK`
      : 'Slip Gaji Supir · TJMK',
  ),
})

onMounted(() => {
  if (route.query.auto === '1' && slip.value) {
    window.setTimeout(printPage, 600)
  }
})
</script>

<template>
  <div class="cetak-page">
    <div class="cetak-toolbar">
      <NuxtLink :to="backTo" class="cetak-back">
        <ArrowLeft class="h-4 w-4" :stroke-width="2.2" />
        <span>Kembali ke Slip Gaji</span>
      </NuxtLink>
      <div class="cetak-toolbar-actions">
        <button v-if="slip" type="button" class="cetak-btn" @click="printPage">
          <Printer class="h-4 w-4" :stroke-width="2.2" />
          <span>Cetak / Simpan PDF</span>
        </button>
      </div>
    </div>

    <div v-if="error || !slip || !settings" class="cetak-error">
      <p><strong>Gagal memuat slip gaji supir.</strong></p>
      <p>Pastikan sesi admin masih aktif lalu coba kembali.</p>
      <NuxtLink to="/admin/muatan/slip" class="cetak-btn">Kembali</NuxtLink>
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

        <!-- Judul Slip -->
        <section class="slip-hero">
          <div>
            <p class="slip-eyebrow">Bukti Pembayaran Muatan &amp; Uang Jalan</p>
            <h2 class="slip-title">SLIP GAJI SUPIR</h2>
          </div>
          <div class="slip-hero-side">
            <p class="slip-driver">{{ slip.driverName }}</p>
            <p class="slip-meta">Periode: {{ slip.periodLabel }}</p>
            <p class="slip-meta">Dicetak: {{ printedDate }}</p>
          </div>
        </section>

        <!-- Ringkasan -->
        <section class="kpi-grid">
          <div class="kpi-card kpi-card--primary">
            <p class="kpi-label">Total Gaji Diterima</p>
            <p class="kpi-value">{{ formatRupiah(slip.summary.netAmount) }}</p>
            <p class="kpi-sub">Red {{ formatRupiah(slip.summary.totalFee) }} · Pinjaman {{ formatRupiah(slip.summary.totalLoan) }}</p>
          </div>
          <div class="kpi-card">
            <p class="kpi-label">Kontainer 20"</p>
            <p class="kpi-value">{{ slip.summary.count20 }} rit</p>
            <p class="kpi-sub">Ukuran 20 Feet</p>
          </div>
          <div class="kpi-card">
            <p class="kpi-label">Kontainer 40"</p>
            <p class="kpi-value">{{ slip.summary.count40 }} rit</p>
            <p class="kpi-sub">Ukuran 40 Feet</p>
          </div>
          <div class="kpi-card">
            <p class="kpi-label">Status Pembayaran</p>
            <p class="kpi-value">{{ slip.summary.unpaidFee > 0 ? 'Belum Lunas' : 'Lunas' }}</p>
            <p class="kpi-sub">
              {{ slip.summary.unpaidFee > 0 ? `Sisa: ${formatRupiah(slip.summary.unpaidFee)}` : `Dibayar: ${formatRupiah(slip.summary.paidFee)}` }}
            </p>
          </div>
        </section>

        <!-- Rincian Muatan -->
        <section class="section-block">
          <h3 class="section-title">Rincian Muatan</h3>
          <p v-if="!slip.items.length" class="empty-note">
            Tidak ada catatan muatan pada periode ini.
          </p>
          <table v-else class="doc-table">
            <thead>
              <tr>
                <th class="col-no">No</th>
                <th class="col-date">Tanggal / Hari</th>
                <th v-if="showDriverColumn" class="col-driver">Supir</th>
                <th class="col-size">Feet</th>
                <th>Tujuan &amp; Keterangan</th>
                <th class="col-status">Status</th>
                <th class="col-money">Biaya / Gaji</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(item, idx) in slip.items" :key="item.id">
                <td class="center">{{ idx + 1 }}</td>
                <td class="nowrap">
                  <strong>{{ formatDateShort(item.loadDate) }}</strong>
                  <div class="sub-line">{{ formatDayNameId(item.loadDate) }}</div>
                </td>
                <td v-if="showDriverColumn"><strong>{{ item.driverName }}</strong></td>
                <td class="center nowrap"><strong>{{ item.containerSize }}</strong></td>
                <td>
                  <strong>{{ item.destination }}</strong>
                  <div v-if="item.containerNo || item.vehiclePlateNumber || item.notes" class="sub-line">
                    {{ [item.containerNo, item.vehiclePlateNumber, item.notes].filter(Boolean).join(' · ') }}
                  </div>
                </td>
                <td class="center nowrap">{{ LOAD_PAYMENT_STATUS_LABELS[item.paymentStatus] }}</td>
                <td class="right nowrap"><strong>{{ formatRupiah(item.driverFee) }}</strong></td>
              </tr>
            </tbody>
            <tfoot>
              <tr class="total-row">
                <td :colspan="showDriverColumn ? 6 : 5" class="right">TOTAL RED (GAJI)</td>
                <td class="right nowrap">{{ formatRupiah(slip.summary.totalFee) }}</td>
              </tr>
            </tfoot>
          </table>
        </section>

        <!-- Rekap Pendapatan per Supir -->
        <section v-if="showDriverColumn && byDriver.length > 1" class="section-block">
          <h3 class="section-title">Pendapatan per Supir (Setelah Dipotong Pinjaman)</h3>
          <table class="doc-table">
            <thead>
              <tr>
                <th>Supir</th>
                <th class="col-size">Muatan</th>
                <th class="col-money">Red (Gaji)</th>
                <th class="col-money">Pinjaman</th>
                <th class="col-money">Hasil</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="drv in byDriver" :key="drv.driverName">
                <td><strong>{{ drv.driverName }}</strong></td>
                <td class="center nowrap">{{ drv.totalTrips }} rit</td>
                <td class="right nowrap">{{ formatRupiah(drv.totalFee) }}</td>
                <td class="right nowrap">{{ formatRupiah(drv.totalLoan) }}</td>
                <td class="right nowrap"><strong>{{ formatRupiah(drv.netAmount) }}</strong></td>
              </tr>
            </tbody>
            <tfoot>
              <tr class="total-row">
                <td colspan="2" class="right">TOTAL</td>
                <td class="right nowrap">{{ formatRupiah(slip.summary.totalFee) }}</td>
                <td class="right nowrap">{{ formatRupiah(slip.summary.totalLoan) }}</td>
                <td class="right nowrap">{{ formatRupiah(slip.summary.netAmount) }}</td>
              </tr>
            </tfoot>
          </table>
        </section>

        <!-- Pinjaman Supir -->
        <section class="section-block">
          <h3 class="section-title">Pinjaman Supir</h3>
          <p v-if="!loans.length" class="empty-note">
            Tidak ada pinjaman supir pada periode ini.
          </p>
          <table v-else class="doc-table loan-table">
            <thead>
              <tr>
                <th class="col-date">Tanggal</th>
                <th v-if="showDriverColumn" class="col-driver">Supir</th>
                <th>Catatan</th>
                <th class="col-money">Jumlah Pinjaman</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="loan in loans" :key="loan.id">
                <td class="nowrap">
                  <strong>{{ formatDateShort(loan.loanDate) }}</strong>
                  <div class="sub-line">{{ formatDayNameId(loan.loanDate) }}</div>
                </td>
                <td v-if="showDriverColumn"><strong>{{ loan.driverName }}</strong></td>
                <td>{{ loan.notes || '—' }}</td>
                <td class="right nowrap"><strong>{{ formatRupiah(loan.amount) }}</strong></td>
              </tr>
            </tbody>
            <tfoot>
              <tr class="total-row">
                <td :colspan="showDriverColumn ? 3 : 2" class="right">TOTAL PINJAMAN</td>
                <td class="right nowrap">{{ formatRupiah(slip.summary.totalLoan) }}</td>
              </tr>
            </tfoot>
          </table>

          <div class="loan-summary">
            <div class="loan-summary-row">
              <span>Red</span>
              <strong>{{ formatRupiah(slip.summary.totalFee) }}</strong>
            </div>
            <div class="loan-summary-row loan-summary-row--loan">
              <span>Pinjaman</span>
              <strong>{{ formatRupiah(slip.summary.totalLoan) }}</strong>
            </div>
            <div class="loan-summary-row loan-summary-row--result">
              <span>Hasil</span>
              <strong>{{ formatRupiah(slip.summary.netAmount) }}</strong>
            </div>
          </div>
        </section>

        <!-- Tanda tangan dua kolom -->
        <section class="sig-grid">
          <div class="sig-box">
            <p class="sig-role">Penerima / Supir,</p>
            <div class="sig-space" />
            <p class="sig-name">{{ slip.driverName }}</p>
            <p class="sig-title">Supir</p>
          </div>
          <div class="sig-box">
            <p class="sig-role">{{ settings.city ? `${settings.city}, ` : '' }}{{ printedDate }}</p>
            <p class="sig-company">{{ settings.companyName }}</p>
            <div class="sig-space">
              <AppStamp />
            </div>
            <p class="sig-name">{{ settings.signerName }}</p>
            <p v-if="settings.signerTitle" class="sig-title">{{ settings.signerTitle }}</p>
          </div>
        </section>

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

.cetak-back {
  background: #ffffff;
  color: #16221b;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.08);
}

.cetak-btn {
  background: #009444;
  color: #ffffff;
  box-shadow: 0 6px 18px rgba(0, 148, 68, 0.35);
}

.cetak-error {
  max-width: 520px;
  margin: 80px auto;
  background: #fff;
  padding: 32px;
  border-radius: 20px;
  text-align: center;
}

.sheet {
  position: relative;
  width: 210mm;
  min-height: 297mm;
  margin: 0 auto;
  background: #ffffff;
  padding: 14mm 16mm 14mm;
  box-shadow: 0 18px 60px rgba(0, 0, 0, 0.14);
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

.watermark {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  pointer-events: none;
  z-index: 0;
}

.watermark-img {
  width: 110mm;
  opacity: 0.045;
  filter: grayscale(100%);
}

.sheet-content {
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  flex: 1;
}

.kop {
  display: flex;
  align-items: center;
  gap: 16px;
  padding-bottom: 12px;
  border-bottom: 3px solid #009444;
}

.kop-logo {
  width: 68px;
  height: 68px;
  object-fit: contain;
  flex-shrink: 0;
}

.kop-text h1 {
  margin: 0;
  font-size: 18px;
  font-weight: 800;
  letter-spacing: 0.02em;
  color: #0f1f16;
}

.kop-address,
.kop-contact,
.kop-meta {
  margin: 3px 0 0;
  font-size: 11px;
  color: #3f4d44;
  line-height: 1.4;
}

.kop-dot {
  margin: 0 6px;
}

.slip-hero {
  margin-top: 16px;
  padding: 16px 20px;
  border-radius: 14px;
  background: linear-gradient(135deg, #0f1f16 0%, #153523 100%);
  color: #ffffff;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
}

.slip-eyebrow {
  margin: 0;
  font-size: 10px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.16em;
  color: #5ce193;
}

.slip-title {
  margin: 4px 0 0;
  font-size: 24px;
  font-weight: 800;
  letter-spacing: -0.02em;
}

.slip-hero-side {
  text-align: right;
}

.slip-driver {
  margin: 0;
  font-size: 18px;
  font-weight: 800;
  color: #ffffff;
}

.slip-meta {
  margin: 3px 0 0;
  font-size: 11px;
  color: rgba(255, 255, 255, 0.78);
}

.kpi-grid {
  margin-top: 14px;
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 10px;
}

.kpi-card {
  border: 1px solid #e3e8e4;
  border-radius: 10px;
  padding: 10px 12px;
  background: #fafcfa;
}

.kpi-card--primary {
  background: #edf9f1;
  border-color: #b7e4c7;
}

.kpi-label {
  margin: 0;
  font-size: 9.5px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: #536358;
}

.kpi-value {
  margin: 4px 0 0;
  font-size: 15px;
  font-weight: 800;
  color: #0f1f16;
}

.kpi-sub {
  margin: 2px 0 0;
  font-size: 10px;
  color: #617066;
}

.section-block {
  margin-top: 18px;
}

.section-title {
  margin: 0 0 8px;
  font-size: 12px;
  font-weight: 800;
  text-transform: uppercase;
  letter-spacing: 0.1em;
  color: #007033;
}

.empty-note {
  padding: 18px;
  border: 1px dashed #cbd5ce;
  border-radius: 10px;
  text-align: center;
  font-size: 12px;
  color: #5c6b61;
}

.doc-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 11.5px;
}

.doc-table th,
.doc-table td {
  border: 1px solid #d9e1db;
  padding: 8px 10px;
  vertical-align: top;
}

.doc-table thead th {
  background: #0f1f16;
  color: #ffffff;
  font-size: 10px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  text-align: left;
}

.doc-table .col-no { width: 34px; text-align: center; }
.doc-table .col-date { width: 100px; }
.doc-table .col-driver { width: 100px; }
.doc-table .col-size { width: 58px; text-align: center; }
.doc-table .col-status { width: 92px; text-align: center; }
.doc-table .col-money { width: 118px; text-align: right; }

.sub-line {
  font-size: 10px;
  color: #5c6b61;
  margin-top: 2px;
}

.center { text-align: center; }
.right { text-align: right; }
.nowrap { white-space: nowrap; }

.total-row td {
  background: #edf9f1;
  font-size: 12.5px;
  font-weight: 800;
  color: #0f1f16;
  border-top: 2px solid #009444;
}

.loan-table .col-money { width: 140px; }

.loan-summary {
  margin-top: 10px;
  margin-left: auto;
  width: 240px;
  border: 1px solid #d9e1db;
  border-radius: 8px;
  overflow: hidden;
  font-size: 11.5px;
}

.loan-summary-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 6px 10px;
  border-bottom: 1px solid #e8eeea;
}

.loan-summary-row:last-child { border-bottom: 0; }

.loan-summary-row--loan {
  background: #fdecec;
  color: #b42318;
}

.loan-summary-row--result {
  background: #edf9f1;
  font-size: 12.5px;
  font-weight: 800;
}

.sig-grid {
  margin-top: 28px;
  padding-bottom: 18px;
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 32px;
  page-break-inside: avoid;
}

.sig-box {
  text-align: center;
  font-size: 11.5px;
}

.sig-role,
.sig-company {
  margin: 0;
  color: #3f4d44;
}

.sig-company {
  font-weight: 700;
  margin-top: 2px;
}

.sig-space {
  position: relative;
  height: 76px;
}

.sig-space :deep(.doc-stamp) {
  left: 50%;
  top: 50%;
  height: 100%;
  transform: translate(-50%, -50%);
}

.sig-name {
  margin: 0;
  font-weight: 800;
  text-decoration: underline;
  color: #0f1f16;
}

.sig-title {
  margin: 2px 0 0;
  font-size: 10.5px;
  color: #5c6b61;
}

.sheet-foot {
  margin-top: auto;
  padding-top: 14px;
  border-top: 1px solid #dfe5e0;
  text-align: center;
  font-size: 10px;
  color: #617066;
}

@media print {
  @page {
    size: A4 portrait;
    margin: 0;
  }

  .cetak-page {
    background: #ffffff;
    padding: 0;
  }

  .cetak-toolbar {
    display: none !important;
  }

  .sheet {
    box-shadow: none;
    margin: 0;
    width: 210mm;
    min-height: 297mm;
  }
}
</style>
