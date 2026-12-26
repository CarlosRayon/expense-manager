import { normalizeName } from './normalizeName'

export type CategoryId =
  | 'casa'
  | 'luz'
  | 'gas'
  | 'agua'
  | 'internet'
  | 'compras'
  | 'ocio'
  | 'coche'
  | 'gasolina'
  | 'astro'
  | 'santillan'
  | 'otros'

export interface Category {
  id: CategoryId
  label: string
  /** What belongs in it, when the label is not enough. */
  hint?: string
  /** Other names used in the note, besides the label. */
  aliases?: readonly string[]
}

export const CATEGORIES: readonly Category[] = [
  { id: 'casa', label: 'Casa', hint: 'Hipoteca, comunidad, seguros' },
  { id: 'luz', label: 'Luz' },
  { id: 'gas', label: 'Gas' },
  { id: 'agua', label: 'Agua' },
  { id: 'internet', label: 'Internet' },
  { id: 'compras', label: 'Compras', aliases: ['compra'] },
  { id: 'ocio', label: 'Ocio' },
  { id: 'coche', label: 'Coche', hint: 'Seguro, mantenimiento' },
  { id: 'gasolina', label: 'Gasolina' },
  { id: 'astro', label: 'Astro', hint: 'Mascota' },
  { id: 'santillan', label: 'Santillán' },
  { id: 'otros', label: 'Otros gastos', aliases: ['otros'] },
]

export function findCategory(name: string): Category | undefined {
  const wanted = normalizeName(name)
  return CATEGORIES.find(({ label, aliases = [] }) =>
    [label, ...aliases].some((known) => normalizeName(known) === wanted)
  )
}
