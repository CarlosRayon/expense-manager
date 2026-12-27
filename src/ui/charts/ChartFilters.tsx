import type { SpendingQuery } from '@/modules/expenses/application/spendingReport'
import { CATEGORIES } from '@/modules/expenses/domain/Category'
import { readPeriod, writePeriod } from './chartsQuery'

interface ChartFiltersProps {
  query: SpendingQuery
  years: { first: number; last: number }
  onChange: (changes: Partial<SpendingQuery>) => void
}

const SELECT =
  'border-line bg-surface h-11 min-w-0 flex-1 basis-40 rounded-xl border px-3 text-base font-semibold sm:flex-none sm:basis-auto'

/** Everything below them changes with them. */
export default function ChartFilters({
  query: { period, category },
  years: { first, last },
  onChange,
}: ChartFiltersProps) {
  const years = Array.from({ length: last - first + 1 }, (_, i) => last - i)

  return (
    <div className="mb-6 flex flex-wrap gap-2">
      <select
        aria-label="Periodo"
        value={writePeriod(period)}
        onChange={({ target }) =>
          onChange({ period: readPeriod(target.value) })
        }
        className={SELECT}
      >
        <option value={writePeriod('latest')}>Últimos 12 meses</option>
        {years.map((year) => (
          <option key={year} value={writePeriod(year)}>
            {year}
          </option>
        ))}
        <option value={writePeriod('all')}>Todos los años</option>
      </select>
      <select
        aria-label="Concepto"
        value={category ?? ''}
        onChange={({ target }) =>
          onChange({
            category:
              CATEGORIES.find(({ id }) => id === target.value)?.id ?? null,
          })
        }
        className={SELECT}
      >
        <option value="">Todo el gasto</option>
        {CATEGORIES.map(({ id, label }) => (
          <option key={id} value={id}>
            {label}
          </option>
        ))}
      </select>
    </div>
  )
}
