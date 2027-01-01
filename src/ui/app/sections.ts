import {
  Bell,
  CalendarDays,
  ChartColumn,
  LockKeyhole,
  type LucideIcon,
  Settings,
} from 'lucide-react'

export interface Section {
  href: string
  label: string
  icon: LucideIcon
}

/**
 * The menu. To open a new page without connection, add it also to the ones that
 * src/app/serwist saves on the device.
 */
export const SECTIONS: readonly Section[] = [
  { href: '/', label: 'Mes', icon: CalendarDays },
  { href: '/graficos', label: 'Gráficos', icon: ChartColumn },
  { href: '/recordatorios', label: 'Recordatorios', icon: Bell },
  { href: '/privado', label: 'Privado', icon: LockKeyhole },
  { href: '/ajustes', label: 'Ajustes', icon: Settings },
]
