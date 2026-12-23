import {
  CalendarClock,
  Clock3,
  Container,
  MessageSquareText,
  PackageCheck,
  Route,
  ShieldCheck,
  Ship,
  Truck,
  type LucideIcon,
} from 'lucide-vue-next'
import type { AdvantageIconName, ServiceIconName, StepIconName } from '#shared/content'

export interface IconOption<T extends string> {
  value: T
  label: string
  icon: LucideIcon
}

export const SERVICE_ICON_OPTIONS: IconOption<ServiceIconName>[] = [
  { value: 'truck', label: 'Truk', icon: Truck },
  { value: 'package', label: 'Paket', icon: PackageCheck },
  { value: 'container', label: 'Kontainer', icon: Container },
  { value: 'ship', label: 'Kapal', icon: Ship },
]

export const STEP_ICON_OPTIONS: IconOption<StepIconName>[] = [
  { value: 'message', label: 'Pesan / konsultasi', icon: MessageSquareText },
  { value: 'calendar', label: 'Jadwal', icon: CalendarClock },
  { value: 'truck', label: 'Truk', icon: Truck },
  { value: 'package', label: 'Serah terima', icon: PackageCheck },
]

export const ADVANTAGE_ICON_OPTIONS: IconOption<AdvantageIconName>[] = [
  { value: 'shield', label: 'Perisai', icon: ShieldCheck },
  { value: 'route', label: 'Rute', icon: Route },
  { value: 'clock', label: 'Jam / jadwal', icon: Clock3 },
  { value: 'message', label: 'Komunikasi', icon: MessageSquareText },
]

const SERVICE_ICONS: Record<ServiceIconName, LucideIcon> = {
  truck: Truck,
  package: PackageCheck,
  container: Container,
  ship: Ship,
}

const STEP_ICONS: Record<StepIconName, LucideIcon> = {
  message: MessageSquareText,
  calendar: CalendarClock,
  truck: Truck,
  package: PackageCheck,
}

const ADVANTAGE_ICONS: Record<AdvantageIconName, LucideIcon> = {
  shield: ShieldCheck,
  route: Route,
  clock: Clock3,
  message: MessageSquareText,
}

export function resolveServiceIcon(name?: string | null): LucideIcon {
  return SERVICE_ICONS[name as ServiceIconName] || Truck
}

export function resolveStepIcon(name?: string | null): LucideIcon {
  return STEP_ICONS[name as StepIconName] || MessageSquareText
}

export function resolveAdvantageIcon(name?: string | null): LucideIcon {
  return ADVANTAGE_ICONS[name as AdvantageIconName] || ShieldCheck
}
