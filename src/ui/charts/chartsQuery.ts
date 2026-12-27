import { CATEGORIES } from '@/modules/expenses/domain/Category'
import type { Period } from '@/modules/expenses/domain/Period'
import type { SpendingQuery } from '@/modules/expenses/application/spendingReport'

/** What is being looked at lives in the address: going back undoes it. */
export function readQuery(params: URLSearchParams): SpendingQuery {
  const category = params.get('concepto')
  return {
    period: readPeriod(params.get('periodo')),
    category: CATEGORIES.find(({ id }) => id === category)?.id ?? null,
  }
}

export function queryHref({ period, category }: SpendingQuery): string {
  const params = new URLSearchParams()
  if (period !== 'latest') params.set('periodo', writePeriod(period))
  if (category) params.set('concepto', category)
  return params.size > 0 ? `/graficos?${params}` : '/graficos'
}

export function readPeriod(text: string | null): Period {
  if (text === 'todo') return 'all'
  return text && /^20\d{2}$/.test(text) ? Number(text) : 'latest'
}

export const writePeriod = (period: Period): string =>
  period === 'all' ? 'todo' : period === 'latest' ? 'ultimos' : String(period)
