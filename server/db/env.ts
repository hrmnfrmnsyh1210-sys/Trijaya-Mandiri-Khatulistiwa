import { existsSync } from 'node:fs'
import { resolve } from 'node:path'

/** Muat file `.env` di root proyek untuk script CLI (tsx). */
export function loadEnvFile(): void {
  const envPath = resolve(process.cwd(), '.env')
  if (!existsSync(envPath)) return
  if (typeof process.loadEnvFile === 'function') {
    try {
      process.loadEnvFile(envPath)
    } catch {
      // abaikan; env mungkin sudah diisi dari shell
    }
  }
}

export function requireDatabaseUrl(): string {
  loadEnvFile()
  const url = process.env.DATABASE_URL || process.env.NUXT_DATABASE_URL || ''
  if (!url) {
    throw new Error(
      'DATABASE_URL belum diatur. Salin .env.example menjadi .env lalu isi kredensial TiDB Cloud Anda.',
    )
  }
  return url
}
