import Link from 'next/link'
import { useState } from 'react'
import type { MonthSpending } from '@/modules/expenses/application/spendingReport'
import type { Money } from '@/modules/expenses/domain/Money'
import type { Month } from '@/modules/expenses/domain/Month'
import {
  capitalize,
  formatCents,
  formatMonth,
  formatMonthName,
} from '@/ui/format'
import { monthHref } from '@/ui/month/monthHref'
import AmountTable from './AmountTable'
import ColumnChart, { AVERAGE_LINE, type Column } from './ColumnChart'
import Hint from './Hint'

interface MonthlyChartProps {
  title: string
  months: MonthSpending[]
  average: Money
  currentMonth: Month
  isTable: boolean
}

export default function MonthlyChart({
  title,
  months,
  average,
  currentMonth,
  isTable,
}: MonthlyChartProps) {
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [previewId, setPreviewId] = useState<string | null>(null)
  const find = (id: string | null) =>
    months.find(({ month }) => month.toString() === id)
  const shown = find(previewId) ?? find(selectedId)

  if (isTable) {
    return (
      <>
        <AmountTable
          title={title}
          headers={['Mes', 'Gasto', 'Un año antes']}
          rows={months
            .filter(({ status }) => status !== 'future')
            .map(({ month, status, total, yearBefore }) => [
              capitalize(formatMonth(month.toString())),
              status === 'empty' ? '–' : formatCents(total.cents),
              yearBefore ? formatCents(yearBefore.cents) : '–',
            ])}
        />
        <LeftOut months={months} />
      </>
    )
  }

  return (
    <>
      <ul className="text-muted mt-5 flex flex-wrap gap-x-4 gap-y-1 text-sm">
        <li className="flex items-center gap-1.5">
          <span aria-hidden className={`w-5 ${AVERAGE_LINE}`} />
          Media
        </li>
        {months.some(({ status }) => status === 'current') && (
          <li className="flex items-center gap-1.5">
            <span aria-hidden className="bg-bar-soft size-3 rounded-[3px]" />
            Mes en curso
          </li>
        )}
      </ul>
      <ColumnChart
        title={title}
        columns={months.map((spending, index) =>
          toColumn(spending, index, months)
        )}
        averageCents={average.cents}
        selectedId={shown?.month.toString() ?? null}
        onSelect={(id) => setSelectedId(id === selectedId ? null : id)}
        onPreview={setPreviewId}
      />
      <div
        aria-live="polite"
        // So that going over the columns does not move what is below.
        className="border-line mt-4 flex items-center gap-3 border-t pt-4 md:min-h-16"
      >
        {shown ? (
          <>
            <div className="min-w-0 flex-1">
              <p className="font-semibold">
                {capitalize(formatMonth(shown.month.toString()))}
                {shown.status !== 'empty' &&
                  `: ${formatCents(shown.total.cents)}`}
              </p>
              <p className="text-muted text-sm">{compare(shown, average)}</p>
            </div>
            {/* With the mouse still on a column it could not be reached. */}
            {shown.month.toString() === selectedId && (
              <Link
                href={monthHref(shown.month, currentMonth)}
                prefetch
                className="button-secondary shrink-0"
              >
                Ver mes
              </Link>
            )}
          </>
        ) : (
          <Hint>Toca un mes para ver cuánto fue y compararlo.</Hint>
        )}
      </div>
      <LeftOut months={months} />
    </>
  )
}

const LOOKS = {
  finished: 'normal',
  current: 'soft',
  empty: 'missing',
  future: 'disabled',
} as const

function toColumn(
  { month, status, total }: MonthSpending,
  index: number,
  months: MonthSpending[]
): Column {
  const text = month.toString()
  const name = formatMonthName(text)
  const isJanuary = month.number === 1
  const januaryIsNext = months[index + 1]?.month.number === 1
  return {
    id: text,
    label: { short: name.charAt(0), long: name.slice(0, 3) },
    detail: isJanuary || index === 0 ? String(month.year) : undefined,
    isDetailOnlyWide: januaryIsNext,
    cents: total.cents,
    look: LOOKS[status],
    description: `${capitalize(formatMonth(text))}: ${
      status === 'empty' ? 'sin gastos' : formatCents(total.cents)
    }`,
  }
}

function compare(
  { month, status, total, yearBefore }: MonthSpending,
  average: Money
): string {
  const difference = total.subtract(average).cents
  const now =
    status === 'current'
      ? 'Todavía no ha terminado.'
      : status === 'empty'
        ? 'No tiene gastos apuntados.'
        : difference === 0
          ? 'Igual que la media.'
          : `${formatCents(Math.abs(difference))} por ${difference > 0 ? 'encima' : 'debajo'} de la media.`
  if (!yearBefore) return now

  const oneYearBefore = formatMonth(month.plus(-12).toString())
  return `${now} En ${oneYearBefore} fueron ${formatCents(yearBefore.cents)}.`
}

/** The months that the average does not count, and why. */
function LeftOut({ months }: { months: MonthSpending[] }) {
  const namesOf = (wanted: MonthSpending['status']) =>
    months
      .filter(({ status }) => status === wanted)
      .map(({ month }) => formatMonthName(month.toString()).toLowerCase())
  const [current] = namesOf('current')
  const empty = namesOf('empty')
  const reasons = [
    ...(current ? [`${current}, que no ha terminado`] : []),
    ...(empty.length > 2
      ? [`los ${empty.length} meses sin gastos`]
      : empty.map((name) => `${name}, que no tiene gastos`)),
  ]
  if (reasons.length === 0) return null

  return (
    <p className="text-muted mt-3 text-sm">
      La media no cuenta {reasons.join(', ni ')}.
    </p>
  )
}
