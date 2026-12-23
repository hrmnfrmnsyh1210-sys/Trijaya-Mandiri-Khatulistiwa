<script setup lang="ts">
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  MapPin,
  MessageCircle,
  Navigation,
  Package,
  Send,
} from 'lucide-vue-next'

const { settings, buildWhatsappLink } = useSettings()

const origin = useState('quote-origin', () => '')
const destination = useState('quote-destination', () => '')

const trimmedOrigin = computed(() => origin.value.trim())
const trimmedDestination = computed(() => destination.value.trim())
const hasRoute = computed(() => Boolean(trimmedOrigin.value || trimmedDestination.value))

const quoteMessage = computed(() => {
  const from = trimmedOrigin.value
  const to = trimmedDestination.value

  if (from && to) {
    return `Halo ${settings.value.companyName}, saya ingin meminta penawaran pengiriman dari ${from} ke ${to}.`
  }
  if (from) {
    return `Halo ${settings.value.companyName}, saya ingin mengirim barang dari ${from}. Mohon informasi rute dan penawarannya.`
  }
  if (to) {
    return `Halo ${settings.value.companyName}, saya ingin mengirim barang ke ${to}. Mohon informasi rute dan penawarannya.`
  }
  return `Halo ${settings.value.companyName}, saya ingin meminta penawaran pengiriman.`
})

const waHref = computed(() => buildWhatsappLink(quoteMessage.value))
const waExternal = computed(() => waHref.value.startsWith('http'))

const serviceChips = ['Pengiriman darat', 'Muatan kontainer', 'Jalur laut']
const trustPoints = ['Konsultasi langsung', 'Rute & jadwal disesuaikan', 'Fokus Kalimantan Barat']

// Formulir permintaan singkat: tersimpan ke tabel `inquiries` di TiDB
// dan tampil di Panel Admin > Pesan Masuk.
const inquiryForm = reactive({ name: '', phone: '', note: '', website: '' })
const inquirySubmitting = ref(false)
const inquirySent = ref(false)
const inquiryError = ref('')

const submitInquiry = async () => {
  if (inquirySubmitting.value) return
  inquiryError.value = ''

  const name = inquiryForm.name.trim()
  const phone = inquiryForm.phone.trim()
  if (name.length < 2) {
    inquiryError.value = 'Nama minimal 2 karakter.'
    return
  }
  if (phone.replace(/\D/g, '').length < 9) {
    inquiryError.value = 'Nomor WhatsApp tidak valid. Contoh: 081234567890.'
    return
  }

  inquirySubmitting.value = true
  try {
    await $fetch('/api/inquiries', {
      method: 'POST',
      body: {
        name,
        phone,
        origin: trimmedOrigin.value,
        destination: trimmedDestination.value,
        message: inquiryForm.note.trim(),
        website: inquiryForm.website,
      },
    })
    inquirySent.value = true
  } catch (error) {
    inquiryError.value = getApiErrorMessage(
      error,
      'Gagal mengirim permintaan. Coba lagi atau hubungi kami via WhatsApp.',
    )
  } finally {
    inquirySubmitting.value = false
  }
}

const resetInquiry = () => {
  inquiryForm.name = ''
  inquiryForm.phone = ''
  inquiryForm.note = ''
  inquiryForm.website = ''
  inquiryError.value = ''
  inquirySent.value = false
}

const sectionRef = ref<HTMLElement | null>(null)
useReveal(sectionRef)
</script>

<template>
  <section
    id="kontak"
    ref="sectionRef"
    class="relative scroll-mt-24 overflow-hidden bg-cream pb-16 pt-2 sm:pb-24 lg:pb-28"
  >
    <div class="mx-auto w-full max-w-[1340px] px-3 sm:px-6 lg:px-8">
      <!-- Orange CTA panel -->
      <div
        data-reveal
        class="relative isolate overflow-hidden rounded-[36px] px-5 py-10 text-white shadow-[0_40px_90px_-45px_rgba(196,74,8,0.8)] sm:rounded-[52px] sm:px-10 sm:py-14 lg:px-16 lg:py-16"
        style="background: radial-gradient(120% 125% at 8% 0%, #ff8b3d 0%, #ff6b1a 42%, #ef5205 100%)"
      >
        <!-- Decorative layers -->
        <div
          class="pointer-events-none absolute -right-24 -top-28 h-[420px] w-[420px] rounded-full bg-white/10"
          aria-hidden="true"
        />
        <div
          class="pointer-events-none absolute -right-10 -top-10 h-[280px] w-[280px] rounded-full border border-white/15"
          aria-hidden="true"
        />
        <div
          class="pointer-events-none absolute -bottom-32 -left-24 h-[380px] w-[380px] rounded-full bg-[#c43c00]/35 blur-[90px]"
          aria-hidden="true"
        />
        <svg
          class="pointer-events-none absolute inset-0 h-full w-full opacity-70"
          viewBox="0 0 1200 620"
          preserveAspectRatio="xMidYMid slice"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M -60 520 C 180 470, 250 220, 540 270 C 790 314, 860 540, 1280 170"
            stroke="#FFFFFF"
            stroke-opacity="0.24"
            stroke-width="2.5"
            stroke-dasharray="5 14"
            stroke-linecap="round"
          />
          <circle cx="360" cy="288" r="8" fill="#FFFFFF" fill-opacity="0.3" />
          <circle cx="895" cy="355" r="8" fill="#FFFFFF" fill-opacity="0.25" />
        </svg>
        <div class="noise-overlay pointer-events-none absolute inset-0 opacity-[0.06] mix-blend-soft-light" aria-hidden="true" />

        <div class="relative z-10 grid items-center gap-10 lg:grid-cols-[1.06fr_0.94fr] lg:gap-14">
          <!-- Left: CTA copy -->
          <div>
            <p
              class="flex items-center gap-2.5 text-[10.5px] font-extrabold uppercase tracking-[0.22em] text-[#3a1a05]"
            >
              <span class="h-1.5 w-1.5 rounded-full bg-[#3a1a05]" />
              Mulai Pengiriman
            </p>

            <h2
              class="mt-5 font-display text-[clamp(2.7rem,11.5vw,4.2rem)] font-extrabold leading-[0.94] tracking-[-0.055em] text-white sm:text-[clamp(3.4rem,5.6vw,4.9rem)]"
            >
              <span class="block">Siap kirim</span>
              <span class="block">ke mana</span>
              <span class="block text-ink">hari ini?</span>
            </h2>

            <p class="mt-5 max-w-[500px] text-[14.5px] leading-[1.7] text-white/90 sm:text-[15.5px]">
              Ceritakan asal, tujuan, dan jenis barang Anda. Tim
              <span class="font-bold text-white">{{ settings.companyName }}</span> siap membantu
              menyesuaikan rute serta jadwal pengiriman.
            </p>

            <div class="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
              <a
                :href="waHref"
                :target="waExternal ? '_blank' : undefined"
                :rel="waExternal ? 'noopener noreferrer' : undefined"
                class="group inline-flex h-14 items-center justify-center gap-3 rounded-full bg-ink pl-6 pr-2.5 text-sm font-extrabold text-white shadow-[0_22px_45px_-18px_rgba(30,15,5,0.65)] transition-all duration-300 hover:-translate-y-0.5 hover:bg-[#221e19]"
              >
                <MessageCircle class="h-5 w-5 text-brand" :stroke-width="2.2" />
                <span>Minta Penawaran</span>
                <span
                  class="ml-1 flex h-9 w-9 items-center justify-center rounded-full bg-white/10 transition-colors duration-300 group-hover:bg-brand"
                >
                  <ArrowUpRight class="h-4 w-4" :stroke-width="2.4" />
                </span>
              </a>

              <a
                href="#layanan"
                class="group inline-flex h-14 items-center justify-center gap-2 rounded-full border border-white/55 bg-white/[0.06] px-6 text-sm font-extrabold text-white transition-colors duration-300 hover:bg-white hover:text-brand-dark"
              >
                <span>Lihat Layanan</span>
                <ArrowRight class="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5" :stroke-width="2.4" />
              </a>
            </div>

            <ul class="mt-8 flex flex-wrap gap-x-6 gap-y-2.5 text-[12px] font-semibold text-white/90">
              <li v-for="point in trustPoints" :key="point" class="flex items-center gap-2">
                <span class="flex h-4 w-4 items-center justify-center rounded-full bg-white/20">
                  <Check class="h-2.5 w-2.5" :stroke-width="3" />
                </span>
                <span>{{ point }}</span>
              </li>
            </ul>
          </div>

          <!-- Right: Route summary card -->
          <div
            class="relative rounded-[30px] bg-white p-5 text-ink shadow-[0_38px_80px_-30px_rgba(76,30,0,0.58)] sm:p-7"
          >
            <div class="flex items-start justify-between gap-4">
              <div class="flex items-center gap-3.5">
                <span
                  class="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-brand-soft text-brand"
                >
                  <Package class="h-[22px] w-[22px]" :stroke-width="2.1" />
                </span>
                <div>
                  <p class="text-[9.5px] font-extrabold uppercase tracking-[0.18em] text-brand">
                    Rencana Pengiriman
                  </p>
                  <h3
                    class="mt-1 font-display text-[20px] font-extrabold leading-tight tracking-[-0.035em] text-ink sm:text-[22px]"
                  >
                    Ringkasan kiriman Anda
                  </h3>
                </div>
              </div>
              <span
                class="hidden shrink-0 rounded-full bg-[#f5f1eb] px-3 py-1.5 text-[10.5px] font-bold text-ink-soft sm:inline-flex"
              >
                Gratis
              </span>
            </div>

            <!-- Route box -->
            <div class="mt-6 rounded-[22px] border border-black/[0.06] bg-[#faf7f2] p-4 sm:p-5">
              <div class="flex items-start gap-3.5">
                <span
                  class="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand text-white"
                >
                  <MapPin class="h-4 w-4" :stroke-width="2.3" />
                </span>
                <div class="min-w-0 flex-1">
                  <p class="text-[9.5px] font-extrabold uppercase tracking-[0.16em] text-ink-mute">
                    Lokasi asal
                  </p>
                  <p
                    class="mt-1 truncate text-[15px] font-bold"
                    :class="trimmedOrigin ? 'text-ink' : 'text-ink-mute/80'"
                  >
                    {{ trimmedOrigin || 'Belum diisi' }}
                  </p>
                </div>
              </div>

              <div class="ml-[15px] flex h-7 items-center" aria-hidden="true">
                <span class="h-full w-px border-l border-dashed border-black/20" />
              </div>

              <div class="flex items-start gap-3.5">
                <span
                  class="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-ink text-white"
                >
                  <Navigation class="h-4 w-4" :stroke-width="2.2" />
                </span>
                <div class="min-w-0 flex-1">
                  <p class="text-[9.5px] font-extrabold uppercase tracking-[0.16em] text-ink-mute">
                    Lokasi tujuan
                  </p>
                  <p
                    class="mt-1 truncate text-[15px] font-bold"
                    :class="trimmedDestination ? 'text-ink' : 'text-ink-mute/80'"
                  >
                    {{ trimmedDestination || 'Belum diisi' }}
                  </p>
                </div>
              </div>
            </div>

            <p class="mt-4 text-[12.5px] leading-relaxed text-ink-soft">
              {{
                hasRoute
                  ? 'Rute Anda sudah tercatat di ringkasan ini. Lanjutkan konsultasi agar kami bisa bantu cocokkan layanan dan jadwalnya.'
                  : 'Isi lokasi asal dan tujuan pada kolom di bagian atas, atau langsung konsultasikan kebutuhan Anda via WhatsApp.'
              }}
            </p>

            <div class="mt-5 flex flex-wrap gap-2">
              <span
                v-for="chip in serviceChips"
                :key="chip"
                class="inline-flex items-center gap-1.5 rounded-full bg-brand-soft px-3 py-1.5 text-[11px] font-bold text-brand-dark"
              >
                <Check class="h-3 w-3" :stroke-width="3" />
                {{ chip }}
              </span>
            </div>

            <!-- Formulir permintaan singkat (tersimpan ke TiDB) -->
            <div class="mt-6 border-t border-black/[0.07] pt-5">
              <template v-if="!inquirySent">
                <div class="flex items-center justify-between gap-3">
                  <p class="text-[10px] font-extrabold uppercase tracking-[0.18em] text-brand">
                    Atau kirim permintaan
                  </p>
                  <span class="hidden text-[11px] font-semibold text-ink-mute sm:inline">Tanpa pindah aplikasi</span>
                </div>
                <p class="mt-1.5 text-[12.5px] leading-relaxed text-ink-soft">
                  Tinggalkan nama dan nomor WhatsApp, tim kami akan menghubungi Anda.
                </p>

                <form class="mt-3.5 space-y-2.5" @submit.prevent="submitInquiry">
                  <div class="grid gap-2.5 sm:grid-cols-2">
                    <div>
                      <label for="inquiry-name" class="sr-only">Nama Anda</label>
                      <input
                        id="inquiry-name"
                        v-model="inquiryForm.name"
                        type="text"
                        name="name"
                        autocomplete="name"
                        maxlength="120"
                        required
                        placeholder="Nama Anda"
                        class="w-full rounded-2xl border border-black/[0.08] bg-[#faf7f2] px-4 py-2.5 text-[13px] font-semibold text-ink outline-none transition placeholder:font-medium placeholder:text-ink-mute/80 focus:border-brand focus:bg-white focus:ring-2 focus:ring-brand/15"
                        :disabled="inquirySubmitting"
                      />
                    </div>
                    <div>
                      <label for="inquiry-phone" class="sr-only">Nomor WhatsApp</label>
                      <input
                        id="inquiry-phone"
                        v-model="inquiryForm.phone"
                        type="tel"
                        inputmode="tel"
                        name="phone"
                        autocomplete="tel"
                        maxlength="30"
                        required
                        placeholder="No. WhatsApp (08xx)"
                        class="w-full rounded-2xl border border-black/[0.08] bg-[#faf7f2] px-4 py-2.5 text-[13px] font-semibold text-ink outline-none transition placeholder:font-medium placeholder:text-ink-mute/80 focus:border-brand focus:bg-white focus:ring-2 focus:ring-brand/15"
                        :disabled="inquirySubmitting"
                      />
                    </div>
                  </div>
                  <div>
                    <label for="inquiry-note" class="sr-only">Jenis barang atau catatan</label>
                    <textarea
                      id="inquiry-note"
                      v-model="inquiryForm.note"
                      rows="2"
                      name="note"
                      maxlength="1000"
                      placeholder="Jenis barang / catatan (opsional)"
                      class="w-full resize-none rounded-2xl border border-black/[0.08] bg-[#faf7f2] px-4 py-2.5 text-[13px] font-semibold text-ink outline-none transition placeholder:font-medium placeholder:text-ink-mute/80 focus:border-brand focus:bg-white focus:ring-2 focus:ring-brand/15"
                      :disabled="inquirySubmitting"
                    />
                  </div>
                  <!-- Honeypot anti-bot: tersembunyi dari pengguna -->
                  <input
                    v-model="inquiryForm.website"
                    type="text"
                    name="website"
                    tabindex="-1"
                    autocomplete="off"
                    class="hidden"
                    aria-hidden="true"
                  />
                  <p v-if="inquiryError" class="text-[12px] font-semibold leading-relaxed text-red-600" role="alert">
                    {{ inquiryError }}
                  </p>
                  <button
                    type="submit"
                    class="group inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-brand px-5 text-[13px] font-extrabold text-white shadow-[0_16px_30px_-16px_rgba(255,107,26,0.95)] transition-all duration-300 hover:-translate-y-0.5 hover:bg-ink disabled:cursor-not-allowed disabled:opacity-60"
                    :disabled="inquirySubmitting"
                  >
                    <Send class="h-4 w-4" :stroke-width="2.2" />
                    <span>{{ inquirySubmitting ? 'Mengirim...' : 'Kirim Permintaan' }}</span>
                  </button>
                </form>
              </template>

              <div v-else class="rounded-2xl border border-brand/15 bg-brand-soft p-4" role="status">
                <div class="flex items-start gap-3">
                  <span class="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand text-white">
                    <Check class="h-4 w-4" :stroke-width="3" />
                  </span>
                  <div>
                    <p class="font-display text-[15px] font-extrabold tracking-[-0.02em] text-ink">
                      Permintaan terkirim!
                    </p>
                    <p class="mt-1 text-[12.5px] leading-relaxed text-ink-soft">
                      Terima kasih, {{ inquiryForm.name.trim() || 'Bapak/Ibu' }}. Tim kami akan menghubungi Anda melalui WhatsApp.
                    </p>
                    <button
                      type="button"
                      class="mt-2.5 inline-flex items-center gap-1.5 text-[12px] font-extrabold text-brand-dark transition hover:text-ink"
                      @click="resetInquiry"
                    >
                      <span>Kirim permintaan lain</span>
                      <ArrowRight class="h-3.5 w-3.5" :stroke-width="2.4" />
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <div class="mt-6 flex items-center justify-between gap-4 border-t border-black/[0.07] pt-5">
              <p class="text-[12px] font-semibold text-ink-soft">Butuh bantuan cepat?</p>
              <a
                :href="waHref"
                :target="waExternal ? '_blank' : undefined"
                :rel="waExternal ? 'noopener noreferrer' : undefined"
                class="inline-flex items-center gap-1.5 text-[12.5px] font-extrabold text-brand transition-colors hover:text-ink"
              >
                <span>Chat sekarang</span>
                <ArrowUpRight class="h-4 w-4" :stroke-width="2.4" />
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>
