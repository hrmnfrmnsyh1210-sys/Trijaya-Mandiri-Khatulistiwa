<script setup lang="ts">
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Eye,
  EyeOff,
  Lock,
  Mail,
  ShieldCheck,
} from 'lucide-vue-next'

useHead({
  title: 'Masuk · Admin Trijaya Mandiri Khatulistiwa',
  meta: [{ name: 'robots', content: 'noindex, nofollow' }],
})

definePageMeta({ layout: 'auth', middleware: 'guest' })

const route = useRoute()
const { fetch: fetchSession } = useUserSession()

const form = reactive({ email: '', password: '' })
const showPassword = ref(false)
const submitting = ref(false)
const errorMessage = ref('')

const highlights = [
  'Kelola layanan, alur proses, dan keunggulan perusahaan',
  'Perbarui kontak WhatsApp, email, alamat, dan jam kerja',
  'Pantau permintaan penawaran yang masuk dari situs',
]

const handleSubmit = async () => {
  if (submitting.value) return
  errorMessage.value = ''
  submitting.value = true
  try {
    await $fetch('/api/auth/login', {
      method: 'POST',
      body: { email: form.email, password: form.password },
    })
    await fetchSession()
    const redirect =
      typeof route.query.redirect === 'string' && route.query.redirect.startsWith('/admin')
        ? route.query.redirect
        : '/admin'
    await navigateTo(redirect)
  } catch (error) {
    errorMessage.value = getApiErrorMessage(error, 'Gagal masuk. Periksa email dan kata sandi Anda.')
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <div class="relative flex min-h-screen items-center justify-center overflow-hidden px-4 py-10 sm:px-6">
    <!-- Backdrop -->
    <div
      class="pointer-events-none absolute inset-0 -z-20 bg-[radial-gradient(115%_95%_at_82%_18%,#ffe2ca_0%,rgba(255,239,226,0.7)_30%,rgba(244,240,233,0)_62%)]"
      aria-hidden="true"
    />
    <div
      class="pointer-events-none absolute -left-40 top-1/3 -z-20 h-[520px] w-[520px] rounded-full bg-white/70 blur-[130px]"
      aria-hidden="true"
    />
    <div
      class="dotted-grid pointer-events-none absolute inset-0 -z-10 opacity-40 [mask-image:linear-gradient(to_bottom,black,transparent_85%)]"
      aria-hidden="true"
    />
    <div class="noise-overlay pointer-events-none absolute inset-0 -z-10 opacity-[0.035] mix-blend-multiply" aria-hidden="true" />

    <div
      class="relative z-10 grid w-full max-w-[1000px] overflow-hidden rounded-[34px] border border-black/[0.06] bg-white shadow-[0_50px_110px_-50px_rgba(60,36,10,0.5)] lg:grid-cols-[0.95fr_1.05fr]"
    >
      <!-- Panel kiri -->
      <div class="relative hidden overflow-hidden bg-ink p-10 text-white lg:flex lg:flex-col">
        <div
          class="pointer-events-none absolute -right-20 -top-20 h-80 w-80 rounded-full bg-brand/30 blur-[90px]"
          aria-hidden="true"
        />
        <div
          class="pointer-events-none absolute -bottom-24 -left-16 h-72 w-72 rounded-full bg-brand/15 blur-[90px]"
          aria-hidden="true"
        />
        <div class="noise-overlay pointer-events-none absolute inset-0 opacity-[0.06] mix-blend-soft-light" aria-hidden="true" />

        <div class="relative">
          <NuxtLink to="/" class="inline-flex items-baseline gap-0.5 font-display text-[30px] font-extrabold leading-none tracking-[-0.055em] text-white">
            <span>trijaya</span>
            <span class="text-brand">.</span>
          </NuxtLink>
          <p class="mt-2 text-[11px] font-bold uppercase tracking-[0.2em] text-white/40">
            Panel Admin
          </p>
        </div>

        <div class="relative mt-auto pt-16">
          <span
            class="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.06] px-3.5 py-1.5 text-[10.5px] font-extrabold uppercase tracking-[0.18em] text-brand"
          >
            <span class="h-1.5 w-1.5 rounded-full bg-brand" />
            Area Terbatas
          </span>
          <h2
            class="mt-5 font-display text-[34px] font-extrabold leading-[1.05] tracking-[-0.045em] text-white"
          >
            Kelola situs<br />
            <span class="text-brand">dengan mudah.</span>
          </h2>
          <ul class="mt-6 space-y-3">
            <li v-for="item in highlights" :key="item" class="flex items-start gap-2.5 text-[13px] leading-relaxed text-white/70">
              <span class="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-brand/20 text-brand">
                <Check class="h-2.5 w-2.5" :stroke-width="3" />
              </span>
              <span>{{ item }}</span>
            </li>
          </ul>
        </div>

        <div class="relative mt-10 flex items-center gap-2 border-t border-white/10 pt-5 text-[11.5px] font-semibold text-white/45">
          <ShieldCheck class="h-4 w-4 text-brand" :stroke-width="2.2" />
          <span>PT Trijaya Mandiri Khatulistiwa · Kalimantan Barat</span>
        </div>
      </div>

      <!-- Panel form -->
      <div class="p-7 sm:p-10 lg:p-12">
        <NuxtLink
          to="/"
          class="inline-flex items-center gap-2 text-[12.5px] font-bold text-ink-soft transition hover:text-brand"
        >
          <ArrowLeft class="h-4 w-4" :stroke-width="2.4" />
          <span>Kembali ke situs</span>
        </NuxtLink>

        <div class="mt-8">
          <p class="text-[10.5px] font-extrabold uppercase tracking-[0.2em] text-brand">
            Panel Admin
          </p>
          <h1
            class="mt-2.5 font-display text-[clamp(1.9rem,4vw,2.35rem)] font-extrabold leading-[1.05] tracking-[-0.045em] text-ink"
          >
            Masuk ke akun Anda
          </h1>
          <p class="mt-3 text-sm leading-relaxed text-ink-soft">
            Gunakan email dan kata sandi administrator untuk mengelola konten situs.
          </p>
        </div>

        <form class="mt-8 space-y-4" @submit.prevent="handleSubmit">
          <div>
            <label for="login-email" class="admin-label">Email</label>
            <div class="relative">
              <Mail
                class="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-mute"
                :stroke-width="2.1"
              />
              <input
                id="login-email"
                v-model="form.email"
                type="email"
                name="email"
                autocomplete="username"
                required
                placeholder="admin@trijayamandiri.id"
                class="admin-input !pl-11"
                :disabled="submitting"
              />
            </div>
          </div>

          <div>
            <label for="login-password" class="admin-label">Kata sandi</label>
            <div class="relative">
              <Lock
                class="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-mute"
                :stroke-width="2.1"
              />
              <input
                id="login-password"
                v-model="form.password"
                :type="showPassword ? 'text' : 'password'"
                name="password"
                autocomplete="current-password"
                required
                placeholder="Masukkan kata sandi"
                class="admin-input !pl-11 !pr-12"
                :disabled="submitting"
              />
              <button
                type="button"
                class="absolute right-2.5 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-ink-mute transition hover:bg-cream hover:text-ink"
                :aria-label="showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'"
                @click="showPassword = !showPassword"
              >
                <EyeOff v-if="showPassword" class="h-4 w-4" :stroke-width="2.1" />
                <Eye v-else class="h-4 w-4" :stroke-width="2.1" />
              </button>
            </div>
          </div>

          <p
            v-if="errorMessage"
            class="rounded-2xl border border-red-100 bg-red-50 px-4 py-3 text-[13px] font-semibold leading-relaxed text-red-700"
            role="alert"
          >
            {{ errorMessage }}
          </p>

          <button
            type="submit"
            class="admin-btn admin-btn--brand h-13 w-full !text-sm"
            :disabled="submitting"
          >
            <span>{{ submitting ? 'Memeriksa...' : 'Masuk ke Panel Admin' }}</span>
            <ArrowRight v-if="!submitting" class="h-4 w-4" :stroke-width="2.4" />
          </button>
        </form>

        <p class="mt-6 text-center text-[12px] leading-relaxed text-ink-mute">
          Akun administrator dikelola melalui file
          <code class="rounded bg-cream px-1.5 py-0.5 font-semibold text-ink-soft">.env</code>
          dan perintah
          <code class="rounded bg-cream px-1.5 py-0.5 font-semibold text-ink-soft">npm run db:seed</code>.
        </p>
      </div>
    </div>
  </div>
</template>
