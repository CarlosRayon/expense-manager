import type { ImportIssue } from '@/modules/expenses/application/importKeepNote'

export const EXPLANATIONS: Record<ImportIssue['kind'], string> = {
  'unknown-category': 'No se ha sumado: el concepto no existe.',
  'ignored-line': 'No se ha sumado: no se sabe de quién o de qué es.',
  unreadable: 'No se ha sumado: no se entiende el importe.',
  'missing-plus': 'Se ha sumado todo, pero parece que falta un «+».',
}
