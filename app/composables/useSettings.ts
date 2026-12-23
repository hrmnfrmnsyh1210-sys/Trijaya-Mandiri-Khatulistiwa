import {
  createDefaultContent,
  type SiteContent,
  type SiteSettings,
} from '#shared/content'

export type { SiteSettings }

export function useSettings() {
  // State ini diisi oleh layout default dari /api/content (data TiDB).
  const content = useState<SiteContent>('site-content', () => createDefaultContent())

  const settings = computed(() => content.value.settings)
  const services = computed(() => content.value.services)
  const steps = computed(() => content.value.steps)
  const advantages = computed(() => content.value.advantages)

  const buildWhatsappLink = (customMessage?: string) => {
    const raw = settings.value.whatsappNumber.replace(/\D/g, '')
    if (!raw || settings.value.whatsappNumber.includes('[')) {
      return '#kontak'
    }
    const normalized = raw.startsWith('0') ? `62${raw.slice(1)}` : raw
    const text =
      customMessage ||
      `Halo ${settings.value.companyName}, saya ingin meminta penawaran pengiriman.`
    return `https://wa.me/${normalized}?text=${encodeURIComponent(text)}`
  }

  return {
    content,
    settings,
    services,
    steps,
    advantages,
    buildWhatsappLink,
  }
}
