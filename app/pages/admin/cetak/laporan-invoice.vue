<script setup lang="ts">
import { ArrowLeft, Printer } from 'lucide-vue-next'
import type { SiteSettings } from '#shared/content'
import {
  DOCUMENT_STATUS_LABELS,
  formatDateId,
  formatDateShort,
  formatRupiah,
  todayIso,
  type InvoiceStatus,
} from '#shared/documents'

definePageMeta({ layout: false, middleware: 'auth' })

interface ReportItem {
  id: number
  number: string
  docDate: string
  status: InvoiceStatus
  customerName: string
  customerAttn: string
  subtotal: number
  discount: number
  taxPercent: number
  taxAmount: number
  total: number
  paidAmount: number
  outstanding: number
  itemCount: number
}

interface ReportResponse {
  period: {
    mode: 'month' | '30_days' | 'year'
    month: string
    year: string
    label: string
  }
  settings: SiteSettings
  summary: {
    totalCount: number
    activeCount: number
    cancelledCount: number
    totalBilled: number
    totalPaid: number
    totalOutstanding: number
    byStatus: Array<{ status: InvoiceStatus; label: string; count: number; total: number }>
  }
  monthlyBreakdown: Array<{
    month: string
    label: string
    count: number
    totalBilled: number
    totalPaid: number
    totalOutstanding: number
  }>
  items: ReportItem[]
}

const route = useRoute()

const queryParams = computed(() => {
  const modeVal = typeof route.query.mode === 'string' ? route.query.mode : 'month'
  const params: Record<string, string> = {
    mode: modeVal === 'year' || modeVal === '30_days' ? modeVal : 'month',
  }
  if (typeof route.query.month === 'string') params.month = route.query.month
  if (typeof route.query.year === 'string') params.year = route.query.year
  if (typeof route.query.status === 'string' && route.query.status) params.status = route.query.status
  if (typeof route.query.search === 'string' && route.query.search) params.search = route.query.search
  return params
})

const { data, error } = await useFetch<ReportResponse>('/api/admin/invoices/report', {
  key: 'cetak-laporan-invoice',
  query: queryParams,
})

const report = computed(() => data.value ?? null)
const settings = computed(() => report.value?.settings ?? null)
const statusLabel = computed(() => {
  const st = route.query.status as InvoiceStatus | undefined
  if (!st || !(st in DOCUMENT_STATUS_LABELS)) return 'Semua Status'
  return DOCUMENT_STATUS_LABELS[st]
})

const backTo = computed(() => {
  const params = new URLSearchParams(queryParams.value)
  return `/admin/invoice/laporan?${params.toString()}`
})

const printedDate = formatDateId(todayIso())

useHead({
  title: computed(() =>
    report.value
      ? `Laporan Invoice ${report.value.period.label} · TJMK`
      : 'Laporan Invoice · TJMK',
  ),
})

const printPage = () => {
  if (import.meta.client) window.print()
}

onMounted(() => {
  if (route.query.auto === '1' && report.value) {
    window.setTimeout(printPage, 600)
  }
})
</script>

<template>
  <div class="cetak-page">
    <div class="cetak-toolbar">
      <NuxtLink :to="backTo" class="cetak-back">
        <ArrowLeft class="h-4 w-4" :stroke-width="2.2" />
        <span>Kembali ke Laporan</span>
      </NuxtLink>
      <div class="cetak-toolbar-actions">
        <button v-if="report" type="button" class="cetak-btn" @click="printPage">
          <Printer class="h-4 w-4" :stroke-width="2.2" />
          <span>Cetak / Simpan PDF</span>
        </button>
      </div>
    </div>

    <div v-if="error || !report || !settings" class="cetak-error">
      <p><strong>Gagal memuat laporan invoice.</strong></p>
      <p>Pastikan sesi admin masih aktif lalu coba kembali.</p>
      <NuxtLink to="/admin/invoice/laporan" class="cetak-btn">Kembali</NuxtLink>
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

        <!-- Hero banner -->
        <section class="rep-hero">
          <div>
            <p class="rep-eyebrow">Rekapitulasi Tagihan &amp; Pembayaran</p>
            <h2 class="rep-title">LAPORAN INVOICE</h2>
          </div>
          <div class="rep-hero-side">
            <p class="rep-period">{{ report.period.label }}</p>
            <p class="rep-meta">Status: {{ statusLabel }}</p>
            <p class="rep-meta">Dicetak: {{ printedDate }}</p>
          </div>
        </section>

        <!-- Ringkasan -->
        <section class="kpi-grid">
          <div class="kpi-card">
            <p class="kpi-label">Total Tagihan</p>
            <p class="kpi-value">{{ formatRupiah(report.summary.totalBilled) }}</p>
            <p class="kpi-sub">{{ report.summary.activeCount }} invoice aktif</p>
          </div>
          <div class="kpi-card kpi-card--green">
            <p class="kpi-label">Sudah Dibayar</p>
            <p class="kpi-value">{{ formatRupiah(report.summary.totalPaid) }}</p>
            <p class="kpi-sub">Lunas &amp; sebagian</p>
          </div>
          <div class="kpi-card kpi-card--amber">
            <p class="kpi-label">Sisa Piutang</p>
            <p class="kpi-value">{{ formatRupiah(report.summary.totalOutstanding) }}</p>
            <p class="kpi-sub">Belum terbayar</p>
          </div>
          <div class="kpi-card">
            <p class="kpi-label">Total Dokumen</p>
            <p class="kpi-value">{{ report.summary.totalCount }}</p>
            <p class="kpi-sub">{{ report.summary.cancelledCount }} dibatalkan</p>
          </div>
        </section>

        <!-- Rekap Bulanan (khusus laporan tahunan) -->
        <section v-if="report.period.mode === 'year' && report.monthlyBreakdown.length" class="section-block">
          <h3 class="section-title">Rekapitulasi per Bulan ({{ report.period.label }})</h3>
          <table class="doc-table">
            <thead>
              <tr>
                <th>Bulan</th>
                <th class="col-count">Jml</th>
                <th class="col-money">Total Tagihan</th>
                <th class="col-money">Sudah Dibayar</th>
                <th class="col-money">Sisa Piutang</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="row in report.monthlyBreakdown" :key="row.month">
                <td>{{ row.label }}</td>
                <td class="center">{{ row.count }}</td>
                <td class="right nowrap">{{ formatRupiah(row.totalBilled) }}</td>
                <td class="right nowrap">{{ formatRupiah(row.totalPaid) }}</td>
                <td class="right nowrap">{{ formatRupiah(row.totalOutstanding) }}</td>
              </tr>
            </tbody>
            <tfoot>
              <tr class="total-row">
                <td>Total</td>
                <td class="center">{{ report.summary.totalCount }}</td>
                <td class="right nowrap">{{ formatRupiah(report.summary.totalBilled) }}</td>
                <td class="right nowrap">{{ formatRupiah(report.summary.totalPaid) }}</td>
                <td class="right nowrap">{{ formatRupiah(report.summary.totalOutstanding) }}</td>
              </tr>
            </tfoot>
          </table>
        </section>

        <!-- Tabel Rincian Invoice -->
        <section class="section-block">
          <h3 class="section-title">Rincian Invoice</h3>
          <p v-if="!report.items.length" class="empty-note">
            Tidak ada invoice yang tercatat pada periode dan filter ini.
          </p>
          <table v-else class="doc-table doc-table--compact">
            <thead>
              <tr>
                <th class="col-no">No</th>
                <th class="col-date">Tanggal</th>
                <th>No. Invoice</th>
                <th>Pelanggan</th>
                <th class="col-status">Status</th>
                <th class="col-money">Total</th>
                <th class="col-money">Dibayar</th>
                <th class="col-money">Sisa</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(item, idx) in report.items" :key="item.id" :class="item.status === 'batal' ? 'row-batal' : ''">
                <td class="center">{{ idx + 1 }}</td>
                <td class="center nowrap">{{ formatDateShort(item.docDate) }}</td>
                <td class="nowrap"><strong>{{ item.number }}</strong></td>
                <td>{{ [item.customerName, item.customerAttn].filter(Boolean).join(' ') }}</td>
                <td class="center nowrap">
                  <span class="st-badge" :class="`st-${item.status}`">
                    {{ DOCUMENT_STATUS_LABELS[item.status] || item.status }}
                  </span>
                </td>
                <td class="right nowrap">{{ formatRupiah(item.total) }}</td>
                <td class="right nowrap">{{ formatRupiah(item.paidAmount) }}</td>
                <td class="right nowrap">{{ formatRupiah(item.outstanding) }}</td>
              </tr>
            </tbody>
            <tfoot>
              <tr class="total-row">
                <td colspan="5" class="right">Total (di luar status Batal)</td>
                <td class="right nowrap">{{ formatRupiah(report.summary.totalBilled) }}</td>
                <td class="right nowrap">{{ formatRupiah(report.summary.totalPaid) }}</td>
                <td class="right nowrap">{{ formatRupiah(report.summary.totalOutstanding) }}</td>
              </tr>
            </tfoot>
          </table>
        </section>

        <p class="report-note">
          Catatan: Invoice dengan status <strong>Batal</strong> tetap ditampilkan pada daftar rincian, namun tidak dihitung ke dalam Total Tagihan, Sudah Dibayar, maupun Sisa Piutang.
        </p>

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
.cetak-toolbar-actions { display: flex; align-items: center; gap: 8px; }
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

.sheet {
  position: relative;
  max-width: 210mm;
  margin: 0 auto;
  background: #fff;
  padding: 15mm 14mm 14mm;
  box-shadow: 0 24px 60px -24px rgba(0, 66, 37, 0.5);
  font-size: 12px;
  line-height: 1.45;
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
.sheet-content { position: relative; z-index: 1; }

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
.watermark-img { display: block; width: 100%; height: auto; opacity: 0.06; }

/* Kop surat */
.kop {
  display: flex;
  gap: 16px;
  align-items: center;
  border-bottom: 2.5px solid var(--brand-dark);
  padding-bottom: 12px;
  margin-bottom: 16px;
  position: relative;
}
.kop::after {
  content: '';
  position: absolute;
  left: 0;
  bottom: -6px;
  width: 120px;
  height: 3px;
  border-radius: 2px;
  background: var(--brand);
}
.kop-logo { height: 60px; width: auto; max-width: 170px; object-fit: contain; flex-shrink: 0; }
.kop-text { border-left: 1px solid var(--line); padding-left: 16px; min-width: 0; }
.kop-text h1 { font-size: 17px; font-weight: 800; letter-spacing: 0.02em; color: var(--brand-deep); margin: 0 0 2px; }
.kop-text p { margin: 0; font-size: 11px; line-height: 1.45; color: #3c4a3f; }
.kop-contact { display: flex; flex-wrap: wrap; column-gap: 8px; }
.kop-dot { color: var(--brand); font-weight: 800; }
.kop-meta { color: var(--muted); font-size: 10.5px; }

/* Hero */
.rep-hero {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  background: linear-gradient(120deg, var(--brand-deep) 0%, var(--brand-dark) 52%, var(--brand) 100%);
  color: #fff;
  border-radius: 12px;
  padding: 14px 18px;
  margin-bottom: 14px;
}
.rep-eyebrow {
  margin: 0 0 2px;
  font-size: 9.5px;
  font-weight: 700;
  letter-spacing: 0.18em;
  text-transform: uppercase;
  color: #a8e6c3;
}
.rep-title { margin: 0; font-size: 22px; font-weight: 800; letter-spacing: 0.12em; }
.rep-hero-side { text-align: right; }
.rep-period { margin: 0; font-size: 15px; font-weight: 800; }
.rep-meta { margin: 2px 0 0; font-size: 11px; color: #c9f0d8; }

/* KPI grid */
.kpi-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 10px;
  margin-bottom: 16px;
}
.kpi-card {
  border: 1px solid var(--line);
  border-radius: 10px;
  padding: 10px 12px;
  background: #f8fbf9;
}
.kpi-card--green { background: #edf8f1; border-color: #c2e5cf; }
.kpi-card--amber { background: #fff9ec; border-color: #f2dfb3; }
.kpi-label {
  margin: 0;
  font-size: 9px;
  font-weight: 800;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: var(--muted);
}
.kpi-value { margin: 4px 0 2px; font-size: 14px; font-weight: 800; color: var(--ink); }
.kpi-sub { margin: 0; font-size: 10px; color: var(--muted); }

/* Sections & Tables */
.section-block { margin-bottom: 16px; }
.section-title {
  margin: 0 0 8px;
  font-size: 12px;
  font-weight: 800;
  text-transform: uppercase;
  letter-spacing: 0.1em;
  color: var(--brand-deep);
}
.empty-note {
  border: 1px dashed var(--line);
  border-radius: 10px;
  padding: 18px;
  text-align: center;
  color: var(--muted);
}
.doc-table {
  width: 100%;
  border-collapse: separate;
  border-spacing: 0;
}
.doc-table th,
.doc-table td {
  padding: 6px 8px;
  font-size: 11px;
  vertical-align: top;
  border-bottom: 1px solid #e3efe6;
  border-right: 1px solid #e3efe6;
}
.doc-table--compact th,
.doc-table--compact td {
  padding: 5.5px 6px;
  font-size: 10px;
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
  letter-spacing: 0.06em;
  font-size: 9.5px;
  text-align: center;
}
.doc-table thead th:first-child { border-top-left-radius: 8px; border-left: 1px solid var(--brand-dark); }
.doc-table thead th:last-child { border-top-right-radius: 8px; border-right: 1px solid var(--brand-dark); }
.doc-table tbody tr:nth-child(even) td { background: #f6faf7; }
.doc-table tbody tr.row-batal td { color: #7a857d; background: #fafafa; }
.doc-table tfoot .total-row td {
  background: #e7f4ec;
  color: var(--brand-deep);
  font-weight: 800;
  border-top: 1.5px solid var(--brand-dark);
  border-bottom: 1.5px solid var(--brand-dark);
  padding-top: 7px;
  padding-bottom: 7px;
}
.doc-table tfoot .total-row td:first-child { border-bottom-left-radius: 8px; }
.doc-table tfoot .total-row td:last-child { border-bottom-right-radius: 8px; }

.center { text-align: center; }
.right { text-align: right; }
.nowrap { white-space: nowrap; }
.col-no { width: 32px; }
.col-count { width: 48px; }
.col-date { width: 64px; }
.col-status { width: 82px; }
.col-money { width: 92px; text-align: right; }

.st-badge {
  display: inline-block;
  padding: 2px 7px;
  border-radius: 999px;
  font-size: 8.5px;
  font-weight: 800;
  text-transform: uppercase;
}
.st-lunas { background: #d9f7e6; color: #04602f; }
.st-sebagian { background: #fef3c7; color: #92400e; }
.st-belum_bayar { background: #ffe1e1; color: #9b1c1c; }
.st-batal { background: #e5e7eb; color: #4b5563; }

.report-note {
  margin: 8px 0 0;
  font-size: 10px;
  color: var(--muted);
}

/* Signature */
.signature { margin-top: 24px; break-inside: avoid; }
.signature-right { margin-left: auto; width: 240px; }
.signature p { margin: 0; font-size: 11.5px; }
.signature-company { font-weight: 800; color: var(--brand-deep); }
.signature-space { height: 56px; }
.signature-name {
  font-weight: 800;
  color: var(--ink);
  text-decoration: underline;
  text-decoration-color: var(--brand);
  text-underline-offset: 4px;
}
.signature-title { font-size: 11px; color: var(--muted); }
.sheet-foot {
  margin-top: 20px;
  padding-top: 8px;
  border-top: 1px solid var(--line);
  text-align: center;
  font-size: 9.5px;
  color: var(--muted);
}

@media print {
  .cetak-page { background: #fff; padding: 0; }
  .cetak-toolbar, .cetak-error { display: none !important; }
  .sheet { box-shadow: none; max-width: none; padding: 0; }
  .sheet::before { display: none; }
  .watermark {
    position: fixed;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
    width: 62%;
  }
  .watermark-img { opacity: 0.06; }
  .doc-table thead { display: table-header-group; }
  .doc-table tr, .rep-hero, .kpi-grid, .signature { break-inside: avoid; }
  @page { size: A4 portrait; margin: 12mm 12mm; }
}
</style>
