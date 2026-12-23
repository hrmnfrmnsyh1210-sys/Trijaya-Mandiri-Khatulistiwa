import { drizzle } from 'drizzle-orm/tidb-serverless'
import * as schema from '../db/schema'

type Database = ReturnType<typeof createDatabase>

let cachedDb: Database | null = null

function createDatabase() {
  const config = useRuntimeConfig()
  const url = config.databaseUrl || process.env.DATABASE_URL || ''
  if (!url) {
    throw createError({
      statusCode: 503,
      message: 'Database belum dikonfigurasi. Isi DATABASE_URL / NUXT_DATABASE_URL dengan kredensial TiDB.',
    })
  }
  return drizzle(url, { schema })
}

/**
 * Instance Drizzle yang terhubung ke TiDB Cloud Serverless lewat HTTP.
 * Driver tidak menyimpan koneksi TCP, jadi aman di-cache per isolate Worker.
 */
export function useDb(): Database {
  if (!cachedDb) cachedDb = createDatabase()
  return cachedDb
}
