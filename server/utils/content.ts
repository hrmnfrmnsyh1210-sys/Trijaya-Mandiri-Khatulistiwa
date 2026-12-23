import { asc, eq } from 'drizzle-orm'
import {
  createDefaultContent,
  SETTING_KEYS,
  type AdvantageContent,
  type ProcessStepContent,
  type ServiceContent,
  type SiteContent,
  type SiteSettings,
} from '#shared/content'
import {
  advantages,
  processSteps,
  services,
  siteSettings,
} from '../db/schema'

export function settingsFromRows(rows: { key: string; value: string }[]): SiteSettings {
  const defaults = createDefaultContent().settings
  const map = new Map(rows.map((row) => [row.key, row.value]))
  for (const key of SETTING_KEYS) {
    const value = map.get(key)
    if (value !== undefined) defaults[key] = value
  }
  return defaults
}

export function mapServiceRow(row: typeof services.$inferSelect): ServiceContent {
  return {
    id: row.id,
    number: row.number,
    title: row.title,
    tag: row.tag,
    description: row.description,
    icon: (row.icon || 'truck') as ServiceContent['icon'],
    featured: Boolean(row.featured),
    sortOrder: row.sortOrder,
    isActive: Boolean(row.isActive),
  }
}

export function mapStepRow(row: typeof processSteps.$inferSelect): ProcessStepContent {
  return {
    id: row.id,
    number: row.number,
    title: row.title,
    description: row.description,
    icon: (row.icon || 'message') as ProcessStepContent['icon'],
    featured: Boolean(row.featured),
    sortOrder: row.sortOrder,
    isActive: Boolean(row.isActive),
  }
}

export function mapAdvantageRow(row: typeof advantages.$inferSelect): AdvantageContent {
  return {
    id: row.id,
    number: row.number,
    title: row.title,
    description: row.description,
    icon: (row.icon || 'shield') as AdvantageContent['icon'],
    sortOrder: row.sortOrder,
    isActive: Boolean(row.isActive),
  }
}

/**
 * Ambil konten publik (hanya yang aktif, terurut). Jika TiDB belum bisa
 * dihubungi / tabel belum dimigrasi, situs tetap tampil dengan konten bawaan.
 */
export async function fetchSiteContent(): Promise<{
  content: SiteContent
  source: 'database' | 'fallback'
}> {
  try {
    const db = useDb()
    const [settingRows, serviceRows, stepRows, advantageRows] = await Promise.all([
      db.select().from(siteSettings),
      db
        .select()
        .from(services)
        .where(eq(services.isActive, true))
        .orderBy(asc(services.sortOrder), asc(services.id)),
      db
        .select()
        .from(processSteps)
        .where(eq(processSteps.isActive, true))
        .orderBy(asc(processSteps.sortOrder), asc(processSteps.id)),
      db
        .select()
        .from(advantages)
        .where(eq(advantages.isActive, true))
        .orderBy(asc(advantages.sortOrder), asc(advantages.id)),
    ])

    return {
      content: {
        settings: settingsFromRows(settingRows),
        services: serviceRows.map(mapServiceRow),
        steps: stepRows.map(mapStepRow),
        advantages: advantageRows.map(mapAdvantageRow),
      },
      source: 'database',
    }
  } catch (error) {
    console.error(
      '[content] Gagal memuat konten dari TiDB, memakai konten bawaan:',
      error instanceof Error ? error.message : error,
    )
    return { content: createDefaultContent(), source: 'fallback' }
  }
}
