import { pathToFileURL } from 'node:url'
import { connect } from '@tidbcloud/serverless'
import { DDL_STATEMENTS } from './ddl'
import { requireDatabaseUrl } from './env'

/** Jalankan seluruh DDL idempoten (CREATE TABLE IF NOT EXISTS) ke TiDB. */
export async function migrate(databaseUrl?: string): Promise<void> {
  const url = databaseUrl || requireDatabaseUrl()
  const connection = connect({ url })
  for (const statement of DDL_STATEMENTS) {
    await connection.execute(statement)
  }
}

const isDirectRun =
  typeof process.argv[1] === 'string' &&
  import.meta.url === pathToFileURL(process.argv[1]).href

if (isDirectRun) {
  migrate()
    .then(() => {
      console.log('Tabel database TiDB siap digunakan.')
    })
    .catch((error) => {
      console.error('Migrasi gagal:', error instanceof Error ? error.message : error)
      process.exitCode = 1
    })
}
