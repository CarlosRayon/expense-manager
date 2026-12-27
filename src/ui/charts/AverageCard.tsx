import { Equal, TrendingDown, TrendingUp } from 'lucide-react'
import { type ReactNode, useState } from 'react'
import type {
  SpendingQuery,
  SpendingReport,
} from '@/modules/expenses/application/spendingReport'
import type { Month } from '@/modules/expenses/domain/Month'
import type { Period } from '@/modules/expenses/domain/Period'
import { formatCents, formatWholeEuros, labelOf } from '@/ui/format'
import MonthlyChart from './MonthlyChart'
import TableToggle from './TableToggle'
import YearlyChart from './YearlyChart'

interface AverageCardProps {
  report: SpendingReport
  query: SpendingQuery
  currentMonth: Month
  onSelectYear: (year: number) => void
}

/** What a month costs, and where that average comes from. */
export default function AverageCard({
  report,
  query: { period, category },
  currentMonth,
  onSelectYear,
}: AverageCardProps) {
  const [isTable, setIsTable] = useState(false)
  const { average } = report
  const title = `Media al mes${category ? ` en ${labelOf(category)}` : ''}`

  if (!average) {
    return (
      <section className="card p-5 md:p-8">
        <h2 className="text-lg font-medium">{title}</h2>
        <p className="text-muted mt-2">
          {period === 'latest' || period === 'all'
            ? 'Aparecerá cuando termine el primer mes con gastos.'
            : `En ${period} todavía no ha terminado ningún mes con gastos.`}
        </p>
      </section>
    )
  }

  return (
    <section aria-labelledby="average-title" className="card p-5 md:p-8">
      <div className="flex items-center justify-between gap-3">
        <h2 id="average-title" className="text-lg font-medium">
          {title}
        </h2>
        <TableToggle isTable={isTable} onChange={setIsTable} />
      </div>
      <p className="text-4xl font-bold tracking-tight min-[360px]:text-5xl">
        {formatCents(average.cents)}
      </p>
      {period === 'all' ? (
        <>
          <Evolution report={report} />
          <YearlyChart
            title={title}
            years={report.years}
            isTable={isTable}
            onSelect={onSelectYear}
          />
        </>
      ) : (
        <>
          <Change report={report} period={period} />
          <MonthlyChart
            title={title}
            months={report.months}
            average={average}
            currentMonth={currentMonth}
            isTable={isTable}
          />
        </>
      )}
    </section>
  )
}

/** Spending more is neither good nor bad here, so it has no colour. */
function Trend({ cents, children }: { cents: number; children: ReactNode }) {
  const Icon = cents === 0 ? Equal : cents > 0 ? TrendingUp : TrendingDown
  return (
    <p className="text-muted mt-2 flex items-start gap-1.5">
      <Icon aria-hidden className="mt-0.5 size-5 shrink-0" />
      <span>{children}</span>
    </p>
  )
}

function Change({
  report: { change },
  period,
}: {
  report: SpendingReport
  period: Exclude<Period, 'all'>
}) {
  if (!change) return null
  const before = period === 'latest' ? 'los 12 meses anteriores' : period - 1

  return (
    <Trend cents={change.cents}>
      {change.cents === 0 ? (
        'Igual '
      ) : (
        <strong className="text-ink font-semibold">
          {formatCents(Math.abs(change.cents))}{' '}
          {change.cents > 0 ? 'más' : 'menos'}{' '}
        </strong>
      )}
      que en {before}
    </Trend>
  )
}

function Evolution({ report: { years, since } }: { report: SpendingReport }) {
  const last = years.at(-1)
  if (!since || !last) return null

  return (
    <Trend cents={last.average.cents - since.average.cents}>
      De <Amount cents={since.average.cents} /> al mes en {since.year} a{' '}
      <Amount cents={last.average.cents} /> en {last.year}
    </Trend>
  )
}

const Amount = ({ cents }: { cents: number }) => (
  <strong className="text-ink font-semibold">{formatWholeEuros(cents)}</strong>
)
