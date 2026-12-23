import { Hash } from '@adonisjs/hash'
import { Scrypt } from '@adonisjs/hash/drivers/scrypt'
import { connect } from '@tidbcloud/serverless'
import { createDefaultContent, SETTING_KEYS } from '../../shared/content'
import { requireDatabaseUrl } from './env'
import { migrate } from './migrate'

async function seed() {
  const url = requireDatabaseUrl()
  const connection = connect({ url })

  // 1. Pastikan semua tabel tersedia.
  await migrate(url)
  console.log('Tabel database siap.')

  const defaults = createDefaultContent()

  // 2. Pengaturan situs (hanya isi key yang belum ada, tidak menimpa editan admin).
  for (const key of SETTING_KEYS) {
    await connection.execute(
      'INSERT IGNORE INTO `site_settings` (`key`, `value`) VALUES (?, ?)',
      [key, defaults.settings[key]],
    )
  }
  console.log('Pengaturan situs awal siap.')

  // 3. Layanan, proses, keunggulan (hanya jika tabel masih kosong).
  const [serviceCountRow] = await connection.execute(
    'SELECT COUNT(*) AS total FROM `services`',
  )
  if (Number(serviceCountRow?.total ?? 0) === 0) {
    for (const item of defaults.services) {
      await connection.execute(
        'INSERT INTO `services` (`number`, `title`, `tag`, `description`, `icon`, `featured`, `sort_order`, `is_active`) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
        [
          item.number,
          item.title,
          item.tag,
          item.description,
          item.icon,
          item.featured ? 1 : 0,
          item.sortOrder,
          item.isActive ? 1 : 0,
        ],
      )
    }
    console.log(`Seed ${defaults.services.length} layanan.`)
  } else {
    console.log('Layanan sudah ada, seed dilewati.')
  }

  const [stepCountRow] = await connection.execute(
    'SELECT COUNT(*) AS total FROM `process_steps`',
  )
  if (Number(stepCountRow?.total ?? 0) === 0) {
    for (const item of defaults.steps) {
      await connection.execute(
        'INSERT INTO `process_steps` (`number`, `title`, `description`, `icon`, `featured`, `sort_order`, `is_active`) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [
          item.number,
          item.title,
          item.description,
          item.icon,
          item.featured ? 1 : 0,
          item.sortOrder,
          item.isActive ? 1 : 0,
        ],
      )
    }
    console.log(`Seed ${defaults.steps.length} langkah proses.`)
  } else {
    console.log('Langkah proses sudah ada, seed dilewati.')
  }

  const [advantageCountRow] = await connection.execute(
    'SELECT COUNT(*) AS total FROM `advantages`',
  )
  if (Number(advantageCountRow?.total ?? 0) === 0) {
    for (const item of defaults.advantages) {
      await connection.execute(
        'INSERT INTO `advantages` (`number`, `title`, `description`, `icon`, `sort_order`, `is_active`) VALUES (?, ?, ?, ?, ?, ?)',
        [
          item.number,
          item.title,
          item.description,
          item.icon,
          item.sortOrder,
          item.isActive ? 1 : 0,
        ],
      )
    }
    console.log(`Seed ${defaults.advantages.length} keunggulan.`)
  } else {
    console.log('Keunggulan sudah ada, seed dilewati.')
  }

  // 4. Akun admin awal.
  const email = (process.env.ADMIN_INITIAL_EMAIL || '').trim().toLowerCase()
  const password = process.env.ADMIN_INITIAL_PASSWORD || ''

  if (!email || !password) {
    console.log(
      'ADMIN_INITIAL_EMAIL / ADMIN_INITIAL_PASSWORD belum diatur, pembuatan akun admin dilewati.',
    )
  } else {
    const existing = await connection.execute(
      'SELECT `id` FROM `admin_users` WHERE `email` = ? LIMIT 1',
      [email],
    )
    if (existing.length > 0) {
      console.log(`Akun admin ${email} sudah ada, seed akun dilewati.`)
    } else if (password.length < 8) {
      console.warn('ADMIN_INITIAL_PASSWORD minimal 8 karakter, akun admin tidak dibuat.')
    } else {
      const hasher = new Hash(new Scrypt({}))
      const passwordHash = await hasher.make(password)
      await connection.execute(
        'INSERT INTO `admin_users` (`email`, `name`, `password_hash`) VALUES (?, ?, ?)',
        [email, 'Administrator', passwordHash],
      )
      console.log(`Akun admin dibuat: ${email}`)
    }
  }

  console.log('Seed selesai.')
}

seed().catch((error) => {
  console.error('Seed gagal:', error instanceof Error ? error.message : error)
  process.exitCode = 1
})
