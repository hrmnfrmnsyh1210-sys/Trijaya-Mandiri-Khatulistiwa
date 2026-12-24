# PT Trijaya Mandiri Khatulistiwa — Situs & Panel Admin

Situs profil perusahaan logistik Kalimantan Barat yang dilengkapi panel admin untuk mengelola konten langsung dari TiDB Cloud Serverless.

## Teknologi

- **Nuxt 4** (Vue 3, SSR, Nitro preset `cloudflare_module`)
- **TiDB Cloud Serverless** diakses lewat driver HTTP `@tidbcloud/serverless` + **Drizzle ORM** (`drizzle-orm/tidb-serverless`)
- **nuxt-auth-utils** untuk sesi login admin (cookie terenkripsi, kata sandi di-hash scrypt)
- **Zod** untuk validasi input API
- **Tailwind CSS v4** + `lucide-vue-next`

## Struktur Singkat

| Lokasi | Keterangan |
| --- | --- |
| `shared/content.ts` | Tipe & konten bawaan situs (dipakai server sebagai fallback dan aplikasi sebagai state awal) |
| `server/db/` | Skema Drizzle, DDL idempoten, script migrate & seed |
| `server/api/` | Endpoint publik (`/api/content`, `/api/inquiries`) dan auth (`/api/auth/*`) |
| `server/api/admin/` | Endpoint CRUD khusus admin (dilindungi `server/middleware/admin-auth.ts`) |
| `server/utils/` | Helper DB, konten, validasi, HTTP, rate limit |
| `app/pages/admin/` | Halaman panel admin |
| `app/layouts/admin.vue`, `auth.vue` | Layout panel admin & halaman login |
| `app/components/home/` | Bagian-bagian beranda yang membaca konten dari TiDB |

## Menjalankan Secara Lokal

1. Pastikan Node.js 20+ terpasang, lalu install dependensi:

   ```bash
   npm install
   ```

2. Salin `.env.example` menjadi `.env`, lalu isi:

   ```dotenv
   DATABASE_URL='mysql://USER:PASSWORD@HOST:4000/trijaya_mandiri?ssl={"rejectUnauthorized":true}'
   NUXT_SESSION_PASSWORD="minimal-32-karakter-rahasia-acak"
   ADMIN_INITIAL_EMAIL="admin@trijayamandiri.id"
   ADMIN_INITIAL_PASSWORD='KataSandiKuatAnda#2026'
   ```

   > Gunakan database khusus (mis. `trijaya_mandiri`), bukan database sistem `sys`.
   > Bungkus nilai dengan tanda kutip tunggal jika mengandung `#`, `!`, atau `$`.

3. Buat tabel dan isi data awal + akun admin:

   ```bash
   npm run db:migrate
   npm run db:seed
   ```

4. Jalankan server pengembangan:

   ```bash
   npm run dev
   ```

   Situs publik: <http://localhost:3000> · Panel admin: <http://localhost:3000/admin>

### Script npm

| Script | Fungsi |
| --- | --- |
| `npm run dev` | Menjalankan Nuxt dev server |
| `npm run build` | Build produksi (Cloudflare Workers) |
| `npm run db:migrate` | Menjalankan DDL idempoten (`CREATE TABLE IF NOT EXISTS`) ke TiDB |
| `npm run db:seed` | Seed pengaturan, layanan, langkah proses, keunggulan, dan akun admin awal |
| `npm run db:generate` | Menghasilkan file SQL dari perubahan `server/db/schema.ts` (drizzle-kit) |

`db:seed` bersifat idempoten: pengaturan hanya diisi bila key belum ada, konten hanya di-seed bila tabelnya kosong, dan akun admin hanya dibuat bila email belum terdaftar.

## Panel Admin

Semua halaman admin berada di bawah `/admin` dan memerlukan login.

| Halaman | Fungsi |
| --- | --- |
| `/admin/login` | Masuk dengan email & kata sandi admin |
| `/admin` | Dashboard: ringkasan jumlah konten, pesan baru, dan pesan terbaru |
| `/admin/pengaturan` | Nama perusahaan, tagline, gambar hero, nomor WhatsApp, email, alamat, jam kerja |
| `/admin/layanan` | Tambah / edit / hapus kartu layanan (ikon, label, urutan, unggulan, aktif) |
| `/admin/proses` | Tambah / edit / hapus langkah proses pengiriman |
| `/admin/keunggulan` | Tambah / edit / hapus poin keunggulan |
| `/admin/pesan` | Daftar permintaan penawaran dari formulir kontak, ubah status (Baru / Diproses / Selesai), balas via WhatsApp, hapus |
| `/admin/penawaran` | Surat penawaran: buat/edit (nomor otomatis `001/TJMK/XII/2026`), status Draft/Terkirim/Disetujui/Ditolak, konversi ke invoice, cetak PDF A4, kirim ringkasan via WhatsApp |
| `/admin/invoice` | Invoice: buat/edit (nomor otomatis `001/INV/TJMK/2026`), status Belum Bayar/Dibayar Sebagian/Lunas/Batal + jumlah dibayar, cetak PDF A4 (terbilang & info transfer), kirim via WhatsApp |
| `/admin/pelanggan` | Data pelanggan tersimpan; otomatis terisi dari dokumen baru, dipakai ulang lewat pilihan pelanggan di form dokumen |
| `/admin/cetak/[id]` | Halaman cetak A4 penawaran/invoice mengikuti format contoh (kop TJMK, tabel, terbilang, tanda tangan) — tombol **Cetak / Simpan PDF** membuka dialog cetak browser |

Dokumen menyimpan salinan data penerima (nama, alamat, telepon) beserta item, diskon, dan PPN; perubahan pelanggan di kemudian hari tidak mengubah dokumen lama.

Perubahan dari panel admin disimpan ke TiDB dan tampil di situs publik saat halaman berikutnya dimuat ulang (SSR membaca `/api/content`).

### Formulir kontak publik

Bagian kontak di beranda (`SceneClosing.vue`) memiliki formulir singkat (nama, nomor WhatsApp, catatan opsional) yang mengirim ke `POST /api/inquiries`. Pesan masuk tersimpan di tabel `inquiries` dan tampil di **Panel Admin → Pesan Masuk**. Formulir dilengkapi honeypot anti-bot dan rate limit sederhana.

### Reset kata sandi admin

`db:seed` tidak menimpa akun yang sudah ada. Untuk mengganti kata sandi:

1. Ubah `ADMIN_INITIAL_PASSWORD` di `.env` (gunakan tanda kutip tunggal bila ada karakter khusus).
2. Hapus akun lama dari tabel `admin_users` (mis. lewat SQL Editor TiDB Cloud) atau ubah `ADMIN_INITIAL_EMAIL` ke alamat baru.
3. Jalankan `npm run db:seed`.

## Fallback Konten Publik

Jika TiDB tidak dapat dihubungi atau tabel belum dibuat, `/api/content` mengembalikan konten bawaan dari `shared/content.ts` sehingga situs publik tetap tampil normal. Panel admin membutuhkan koneksi database.

## Deploy ke Vercel

Preset Nitro dipilih otomatis di `nuxt.config.ts`: bila env `VERCEL` ter-set (otomatis di Vercel), dipakai preset `vercel`; selain itu `cloudflare_module`. Override bisa lewat env `NITRO_PRESET` (mis. `NITRO_PRESET=vercel`).

Di dashboard Vercel (Project → Settings → Environment Variables) isi, untuk Production (& Preview bila perlu):

| Env | Keterangan |
| --- | --- |
| `NUXT_DATABASE_URL` | Connection string TiDB, sama dengan `DATABASE_URL` di `.env` |
| `NUXT_SESSION_PASSWORD` | Kunci enkripsi cookie sesi (minimal 32 karakter) |
| `NUXT_PUBLIC_SITE_URL` | Domain kanonis `https://www.tjmk.biz.id` (untuk canonical, OpenGraph, sitemap, robots.txt) |

Tidak perlu mengatur Build/Output Directory manual — biarkan deteksi framework Nuxt, build command `npm run build`. Hasilnya berupa `.vercel/output` (Serverless Functions).

## Deploy ke Cloudflare Workers

Build produksi memakai preset `cloudflare_module`:

```bash
npm run build
npx wrangler --cwd .output deploy
```

Konfigurasi hasil build (`.output/server/wrangler.json`) sudah membawa `compatibility_flags: ["nodejs_compat", ...]`, binding aset `ASSETS`, dan R2 bucket dari `wrangler.jsonc`.

Setel secret berikut di Cloudflare (Dashboard → Workers → Settings → Variables and Secrets, atau `npx wrangler secret put`):

| Secret | Keterangan |
| --- | --- |
| `NUXT_DATABASE_URL` | Connection string TiDB, sama dengan `DATABASE_URL` di `.env` |
| `NUXT_SESSION_PASSWORD` | Kunci enkripsi cookie sesi (minimal 32 karakter, gunakan nilai yang sama dengan `.env` atau buat baru) |

`NUXT_PUBLIC_R2_BASE_URL` bersifat opsional dan dapat diisi sebagai variable biasa. `NUXT_PUBLIC_SITE_URL` juga diisi sebagai variable biasa dengan nilai `https://www.tjmk.biz.id` agar canonical/OpenGraph/sitemap/robots.txt memakai domain baru (bila tidak diisi, fallback-nya sudah `https://www.tjmk.biz.id` dari `nuxt.config.ts`).
