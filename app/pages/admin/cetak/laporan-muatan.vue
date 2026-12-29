<script setup lang="ts">
import { ArrowLeft, Printer } from 'lucide-vue-next'
import type { SiteSettings } from '#shared/content'
import {
  BULAN_INDONESIA,
  formatDateId,
  formatDateShort,
  todayIso,
} from '#shared/documents'
import {
  formatDayNameId,
  type DriverLoadListResponse,
} from '#shared/loads'

definePageMeta({ layout: false, middleware: 'auth' })

const route = useRoute()

const queryParams = computed(() => {
  const params: Record<string, string> = {}
  if (typeof route.query.dateFrom === 'string' && route.query.dateFrom) params.dateFrom = route.query.dateFrom
  if (typeof route.query.dateTo === 'string' && route.query.dateTo) params.dateTo = route.query.dateTo
  if (!params.dateFrom && !params.dateTo && typeof route.query.month === 'string' && route.query.month) {
    params.month = route.query.month
  }
  if (typeof route.query.driver === 'string' && route.query.driver) params.driver = route.query.driver
  if (typeof route.query.search === 'string' && route.query.search) params.search = route.query.search
  return params
})

const [loadsRes, settingsRes] = await Promise.all([
  useFetch<DriverLoadListResponse>('/api/admin/loads', {
    key: 'cetak-laporan-muatan',
    query: queryParams,
  }),
  useFetch<SiteSettings>('/api/admin/settings', {
    key: 'cetak-laporan-muatan-settings',
  }),
])

const data = computed(() => loadsRes.data.value ?? null)
const settings = computed(() => settingsRes.data.value ?? null)
const error = computed(() => loadsRes.error.value || settingsRes.error.value)
const includePhotos = ref(true)

const itemsWithPhotos = computed(() =>
  (data.value?.items ?? []).filter((item) => (item.photos?.length || 0) > 0),
)
const totalPhotosCount = computed(() =>
  itemsWithPhotos.value.reduce((sum, item) => sum + item.photos.length, 0),
)

const periodLabel = computed(() => {
  const from = queryParams.value.dateFrom
  const to = queryParams.value.dateTo
  if (from || to) {
    return `${from ? formatDateId(from) : 'Awal'} s/d ${to ? formatDateId(to) : 'Sekarang'}`
  }
  const m = queryParams.value.month
  if (m && /^\d{4}-\d{2}$/.test(m)) {
    const [y, mon] = m.split('-').map(Number)
    return `${BULAN_INDONESIA[(mon || 1) - 1] || ''} ${y}`.trim()
  }
  return 'Semua Periode'
})

const filterMetaLabel = computed(() => {
  return queryParams.value.driver ? `Supir: ${queryParams.value.driver}` : 'Semua Supir'
})

const backTo = computed(() => {
  const params = new URLSearchParams(queryParams.value)
  const qs = params.toString()
  return qs ? `/admin/muatan?${qs}` : '/admin/muatan'
})

const printedDate = formatDateId(todayIso())

const printPage = () => {
  if (import.meta.client) window.print()
}

useHead({
  title: computed(() => `Laporan Muatan ${periodLabel.value} · TJMK`),
})

onMounted(() => {
  if (route.query.auto === '1' && data.value) {
    window.setTimeout(printPage, 600)
  }
})
</script>

<template>
  <div class="cetak-page">
    <div class="cetak-toolbar">
      <NuxtLink :to="backTo" class="cetak-back">
        <ArrowLeft class="h-4 w-4" :stroke-width="2.2" />
        <span>Kembali ke Daftar Muatan</span>
      </NuxtLink>
      <div class="cetak-toolbar-actions">
        <label v-if="data && totalPhotosCount > 0" class="cetak-toggle">
          <input v-model="includePhotos" type="checkbox" />
          <span>Sertakan Foto Bukti ({{ totalPhotosCount }})</span>
        </label>
        <button v-if="data" type="button" class="cetak-btn" @click="printPage">
          <Printer class="h-4 w-4" :stroke-width="2.2" />
          <span>Cetak / Simpan PDF</span>
        </button>
      </div>
    </div>

    <div v-if="error || !data || !settings" class="cetak-error">
      <p><strong>Gagal memuat laporan muatan.</strong></p>
      <p>Pastikan sesi admin masih aktif lalu coba kembali.</p>
      <NuxtLink to="/admin/muatan" class="cetak-btn">Kembali</NuxtLink>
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
            <p class="rep-eyebrow">Rekapitulasi Pengiriman Kontainer</p>
            <h2 class="rep-title">LAPORAN MUATAN</h2>
          </div>
          <div class="rep-hero-side">
            <p class="rep-period">{{ periodLabel }}</p>
            <p class="rep-meta">{{ filterMetaLabel }}</p>
            <p class="rep-meta">Dicetak: {{ printedDate }}</p>
          </div>
        </section>

        <!-- Ringkasan -->
        <section class="kpi-grid">
          <div class="kpi-card kpi-card--green">
            <p class="kpi-label">Total Muatan</p>
            <p class="kpi-value">{{ data.summary.totalTrips }} rit</p>
            <p class="kpi-sub">{{ data.byDriver.length }} supir bertugas</p>
          </div>
          <div class="kpi-card">
            <p class="kpi-label">Kontainer 20"</p>
            <p class="kpi-value">{{ data.summary.count20 }} rit</p>
            <p class="kpi-sub">20 Feet</p>
          </div>
          <div class="kpi-card">
            <p class="kpi-label">Kontainer 40"</p>
            <p class="kpi-value">{{ data.summary.count40 }} rit</p>
            <p class="kpi-sub">40 Feet</p>
          </div>
          <div class="kpi-card">
            <p class="kpi-label">Kontainer 45"</p>
            <p class="kpi-value">{{ data.summary.count45 }} rit</p>
            <p class="kpi-sub">45 Feet</p>
          </div>
        </section>

        <!-- Rekap per Supir -->
        <section v-if="data.byDriver.length" class="section-block">
          <h3 class="section-title">Rekapitulasi per Supir</h3>
          <table class="doc-table doc-table--compact">
            <thead>
              <tr>
                <th class="col-no">No</th>
                <th>Nama Supir</th>
                <th class="col-count">Total Rit</th>
                <th class="col-count">20"</th>
                <th class="col-count">40"</th>
                <th class="col-count">45"</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(drv, idx) in data.byDriver" :key="drv.driverName">
                <td class="center">{{ idx + 1 }}</td>
                <td><strong>{{ drv.driverName }}</strong></td>
                <td class="center"><strong>{{ drv.totalTrips }}</strong></td>
                <td class="center">{{ drv.count20 }}</td>
                <td class="center">{{ drv.count40 }}</td>
                <td class="center">{{ drv.count45 }}</td>
              </tr>
            </tbody>
          </table>
        </section>

        <!-- Rincian Muatan -->
        <section class="section-block">
          <h3 class="section-title">Rincian Daftar Muatan</h3>
          <p v-if="!data.items.length" class="empty-note">
            Tidak ada catatan muatan pada periode dan filter ini.
          </p>
          <table v-else class="doc-table doc-table--compact">
            <thead>
              <tr>
                <th class="col-no">No</th>
                <th class="col-date">Tanggal</th>
                <th>Supir &amp; Armada</th>
                <th class="col-size">Feet</th>
                <th>Tujuan &amp; No. Kontainer</th>
                <th>Catatan</th>
                <th v-if="includePhotos" class="col-proof">Bukti</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(item, idx) in data.items" :key="item.id">
                <td class="center">{{ idx + 1 }}</td>
                <td class="center nowrap">
                  {{ formatDateShort(item.loadDate) }}
                  <span class="sub-muted">({{ formatDayNameId(item.loadDate) }})</span>
                </td>
                <td>
                  <strong>{{ item.driverName }}</strong>
                  <span v-if="item.vehiclePlateNumber" class="sub-muted"> · {{ item.vehiclePlateNumber }}</span>
                </td>
                <td class="center nowrap">{{ item.containerSize }}</td>
                <td>
                  {{ item.destination }}
                  <span v-if="item.containerNo" class="sub-muted"> · {{ item.containerNo }}</span>
                </td>
                <td>{{ item.notes || '—' }}</td>
                <td v-if="includePhotos" class="center">
                  <div v-if="item.photos?.length" class="tbl-thumbs">
                    <img
                      v-for="photo in item.photos.slice(0, 2)"
                      :key="photo.id"
                      :src="photo.photoUrl"
                      :alt="photo.fileName || 'Bukti'"
                      class="tbl-thumb"
                    />
                    <span v-if="item.photos.length > 2" class="tbl-thumb-more">+{{ item.photos.length - 2 }}</span>
                  </div>
                  <span v-else class="sub-muted">—</span>
                </td>
              </tr>
            </tbody>
            <tfoot>
              <tr class="total-row">
                <td :colspan="includePhotos ? 7 : 6" class="right">Total Muatan: {{ data.summary.totalTrips }} rit</td>
              </tr>
            </tfoot>
          </table>
        </section>

        <!-- Lampiran Foto Bukti Kontainer -->
        <section v-if="includePhotos && itemsWithPhotos.length" class="section-block proof-appendix">
          <h3 class="section-title">Lampiran Foto Bukti Kontainer ({{ totalPhotosCount }} Foto)</h3>
          <div class="proof-groups">
            <div v-for="item in itemsWithPhotos" :key="`proof-${item.id}`" class="proof-group">
              <div class="proof-group-head">
                <div>
                  <strong>{{ item.driverName }}</strong>
                  <span v-if="item.vehiclePlateNumber" class="sub-muted"> · {{ item.vehiclePlateNumber }}</span>
                  <span> — {{ item.containerSize }} {{ item.destination }}</span>
                  <span v-if="item.containerNo" class="proof-cont">({{ item.containerNo }})</span>
                </div>
                <span class="proof-date">
                  {{ formatDateShort(item.loadDate) }} · {{ item.photos.length }} foto
                </span>
              </div>
              <div class="proof-grid">
                <figure v-for="photo in item.photos" :key="photo.id" class="proof-card">
                  <img :src="photo.photoUrl" :alt="photo.fileName || 'Bukti kontainer'" class="proof-img" />
                  <figcaption v-if="photo.caption" class="proof-cap">{{ photo.caption }}</figcaption>
                </figure>
              </div>
            </div>
          </div>
        </section>

        <div class="signature signature-right">
          <p>{{ settings.city ? `${settings.city}, ` : '' }}{{ printedDate }}</p>
          <p class="signature-company">{{ settings.companyName }}</p>
          <div class="signature-space" />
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
.cetak-toolbar-actions { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
.cetak-toggle {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  height: 40px;
  padding: 0 14px;
  border-radius: 999px;
  background: #fff;
  border: 1px solid rgba(0, 66, 37, 0.16);
  font-size: 12.5px;
  font-weight: 700;
  color: var(--brand-deep);
  cursor: pointer;
}
.cetak-toggle input { accent-color: var(--brand); }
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
.rep-title { margin: 0; font-size: 21px; font-weight: 800; letter-spacing: 0.1em; }
.rep-hero-side { text-align: right; }
.rep-period { margin: 0; font-size: 15px; font-weight: 800; }
.rep-meta { margin: 2px 0 0; font-size: 11px; color: #c9f0d8; }

/* KPI grid */
.kpi-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 10px;
  margin-bottom: 14px;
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
.kpi-value { margin: 4px 0 2px; font-size: 13.5px; font-weight: 800; color: var(--ink); }
.kpi-sub { margin: 0; font-size: 10px; color: var(--muted); }

/* Sections & Tables */
.section-block { margin-bottom: 14px; }
.section-title {
  margin: 0 0 7px;
  font-size: 11.5px;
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
  padding: 5.5px 7px;
  font-size: 10.5px;
  vertical-align: top;
  border-bottom: 1px solid #e3efe6;
  border-right: 1px solid #e3efe6;
}
.doc-table--compact th,
.doc-table--compact td {
  padding: 5px 6px;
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
  font-size: 9px;
  text-align: center;
}
.doc-table thead th:first-child { border-top-left-radius: 8px; border-left: 1px solid var(--brand-dark); }
.doc-table thead th:last-child { border-top-right-radius: 8px; border-right: 1px solid var(--brand-dark); }
.doc-table tbody tr:nth-child(even) td { background: #f6faf7; }
.doc-table tfoot .total-row td {
  background: #e7f4ec;
  color: var(--brand-deep);
  font-weight: 800;
  border-top: 1.5px solid var(--brand-dark);
  border-bottom: 1.5px solid var(--brand-dark);
  padding-top: 6px;
  padding-bottom: 6px;
}
.doc-table tfoot .total-row td:first-child { border-bottom-left-radius: 8px; }
.doc-table tfoot .total-row td:last-child { border-bottom-right-radius: 8px; }

.center { text-align: center; }
.right { text-align: right; }
.nowrap { white-space: nowrap; }
.col-no { width: 28px; }
.col-count { width: 38px; }
.col-date { width: 92px; }
.col-size { width: 42px; }
.col-proof { width: 82px; }
.col-status { width: 84px; }
.col-money { width: 88px; text-align: right; }
.sub-muted { color: var(--muted); font-size: 9.5px; }

.tbl-thumbs {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 3px;
}
.tbl-thumb {
  width: 26px;
  height: 26px;
  object-fit: cover;
  border-radius: 4px;
  border: 1px solid #d9e9de;
}
.tbl-thumb-more {
  font-size: 9px;
  font-weight: 800;
  color: var(--brand-dark);
  padding: 0 2px;
}

.proof-appendix { margin-top: 16px; }
.proof-groups { display: grid; gap: 12px; }
.proof-group {
  border: 1px solid var(--line);
  border-radius: 10px;
  padding: 10px;
  background: #fafcfa;
  break-inside: avoid;
}
.proof-group-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 10px;
  padding-bottom: 7px;
  margin-bottom: 8px;
  border-bottom: 1px solid #e3efe6;
  font-size: 11px;
}
.proof-cont { font-weight: 700; color: var(--brand-deep); margin-left: 4px; }
.proof-date { font-size: 10px; font-weight: 700; color: var(--muted); white-space: nowrap; }
.proof-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 8px;
}
.proof-card {
  margin: 0;
  border: 1px solid #e3efe6;
  border-radius: 8px;
  overflow: hidden;
  background: #fff;
  break-inside: avoid;
}
.proof-img {
  display: block;
  width: 100%;
  height: 120px;
  object-fit: cover;
}
.proof-cap {
  padding: 4px 6px;
  font-size: 9px;
  color: var(--muted);
  border-top: 1px solid #eef4ef;
}

.st-badge {
  display: inline-block;
  padding: 2px 7px;
  border-radius: 999px;
  font-size: 8.5px;
  font-weight: 800;
  text-transform: uppercase;
}
.st-dibayar { background: #d9f7e6; color: #04602f; }
.st-belum_dibayar { background: #fef3c7; color: #92400e; }

/* Signature */
.signature { margin-top: 22px; break-inside: avoid; }
.signature-right { margin-left: auto; width: 240px; }
.signature p { margin: 0; font-size: 11.5px; }
.signature-company { font-weight: 800; color: var(--brand-deep); }
.signature-space { height: 54px; }
.signature-name {
  font-weight: 800;
  color: var(--ink);
  text-decoration: underline;
  text-decoration-color: var(--brand);
  text-underline-offset: 4px;
}
.signature-title { font-size: 11px; color: var(--muted); }
.sheet-foot {
  margin-top: 18px;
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
