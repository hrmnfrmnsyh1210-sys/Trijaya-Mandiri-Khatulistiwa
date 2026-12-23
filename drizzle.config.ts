import type { Config } from 'drizzle-kit'

/**
 * Konfigurasi drizzle-kit untuk `npm run db:generate`.
 * Penerapan skema ke TiDB dilakukan oleh `npm run db:migrate` / `npm run db:seed`
 * (lihat server/db/ddl.ts) karena driver TiDB Cloud Serverless berbasis HTTP.
 */
export default {
  schema: './server/db/schema.ts',
  out: './server/db/migrations',
  dialect: 'mysql',
} satisfies Config
