import {
  Car,
  Droplet,
  Flame,
  Fuel,
  House,
  type LucideIcon,
  MapPin,
  Package,
  PawPrint,
  ShoppingCart,
  Ticket,
  Wifi,
  Zap,
} from 'lucide-react'
import type { CategoryId } from '@/modules/expenses/domain/Category'

export const CATEGORY_ICONS: Record<CategoryId, LucideIcon> = {
  casa: House,
  luz: Zap,
  gas: Flame,
  agua: Droplet,
  internet: Wifi,
  compras: ShoppingCart,
  ocio: Ticket,
  coche: Car,
  gasolina: Fuel,
  astro: PawPrint,
  santillan: MapPin,
  otros: Package,
}
