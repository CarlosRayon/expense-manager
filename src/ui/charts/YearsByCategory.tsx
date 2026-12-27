import { ChevronRight } from 'lucide-react'
import { useState } from 'react'
import type {
  CategorySpending,
  SpendingReport,
  YearSpending,
} from '@/modules/expenses/application/spendingReport'
import type { CategoryId } from '@/modules/expenses/domain/Category'
import { CATEGORY_ICONS } from '@/ui/categoryIcons'
import { formatWholeEuros, labelOf } from '@/ui/format'
import AmountTable from './AmountTable'
import TableToggle from './TableToggle'

interface YearsByCategoryProps {
  report: SpendingReport
  onSelect: (category: CategoryId) => void
}

export default function YearsByCategory({
  report: { categories, years },
  onSelect,
}: YearsByCategoryProps) {
  const [isTable, setIsTable] = useState(false)
  const firstYear = years[0].year
  const lastYear = years.at(-1)!.year
  const averageOf = ({ years }: CategorySpending) => years.at(-1)!.average.cents
  const sorted = categories.toSorted(
    (one, other) => averageOf(other) - averageOf(one)
  )

  return (
    <section aria-labelledby="years-title" className="card p-5 md:p-8">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 id="years-title" className="text-xl font-bold">
            Cómo ha cambiado cada concepto
          </h2>
          <p className="text-muted mt-0.5 text-sm">
            Media al mes de cada año
            {firstYear < lastYear && `, de ${firstYear} a ${lastYear}`}
          </p>
        </div>
        <TableToggle isTable={isTable} onChange={setIsTable} />
      </div>
      {isTable ? (
        // The latest first: on a phone the oldest ones do not fit.
        <AmountTable
          title="Media al mes de cada año"
          headers={[
            'Concepto',
            ...latestFirst(years).map(({ year }) => `${year}`),
          ]}
          rows={sorted.map(({ category, years }) => [
            labelOf(category),
            ...latestFirst(years).map(({ average }) =>
              formatWholeEuros(average.cents)
            ),
          ])}
        />
      ) : (
        <ul className="divide-line mt-2 divide-y">
          {sorted.map((spending) => {
            const { category, since } = spending
            const Icon = CATEGORY_ICONS[category]
            return (
              <li key={category}>
                <button
                  onClick={() => onSelect(category)}
                  className="hover:bg-field flex w-full items-center gap-3 py-3 text-left"
                >
                  <span className="bg-field hidden size-10 shrink-0 place-items-center rounded-xl min-[360px]:grid">
                    <Icon aria-hidden className="size-5" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold">
                      {labelOf(category)}
                    </span>
                    <span className="text-muted block text-sm">
                      {since
                        ? `${formatWholeEuros(since.average.cents)} en ${since.year}`
                        : 'Antes casi no se apuntaba'}
                    </span>
                  </span>
                  <SmallColumns spending={spending} />
                  <span className="w-16 shrink-0 text-right font-semibold tabular-nums">
                    {formatWholeEuros(averageOf(spending))}
                  </span>
                  <ChevronRight
                    aria-hidden
                    className="text-muted hidden size-5 shrink-0 sm:block"
                  />
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}

const latestFirst = (years: YearSpending[]) => years.toReversed()

/** One per year, the last one darker. The amounts are in the table. */
function SmallColumns({ spending: { years } }: { spending: CategorySpending }) {
  const largest = Math.max(...years.map(({ average }) => average.cents), 1)
  return (
    <span
      aria-hidden
      className="border-line flex h-9 shrink-0 items-end gap-1 border-b"
    >
      {years.map(({ year, average }, index) => (
        <span
          key={year}
          style={{ height: `${Math.max(average.cents / largest, 0) * 100}%` }}
          className={`w-2 rounded-t-sm ${index === years.length - 1 ? 'bg-ink' : 'bg-bar'}`}
        />
      ))}
    </span>
  )
}
