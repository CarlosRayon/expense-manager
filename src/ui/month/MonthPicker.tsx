'use client'

import { ChevronLeft, ChevronRight } from 'lucide-react'
import { formatMonthName } from '@/ui/format'

export interface MonthStatus {
  month: string
  /** Someone still owes money. */
  isPending: boolean
}

interface MonthPickerProps {
  month: string
  currentMonth: string
  savedMonths: MonthStatus[]
  onSelect: (month: string) => void
}

const PAST_YEARS = 2
const MONTH_NUMBERS = Array.from({ length: 12 }, (_, index) =>
  String(index + 1).padStart(2, '0')
)

export default function MonthPicker({
  month,
  currentMonth,
  savedMonths,
  onSelect,
}: MonthPickerProps) {
  const [year, number] = month.split('-')
  const statuses = new Map(
    savedMonths.map(({ month, isPending }) => [month, isPending])
  )

  const describe = (option: string) => {
    const isPending = statuses.get(option)
    if (isPending === undefined) return formatMonthName(option)
    return `${formatMonthName(option)} · ${isPending ? 'pendiente' : 'saldado'}`
  }
  const selectYear = (selected: string) => {
    const target = `${selected}-${number}`
    onSelect(target > currentMonth ? currentMonth : target)
  }

  return (
    <div className="mb-6 flex items-center gap-2">
      <ArrowButton
        label="Mes anterior"
        icon={ChevronLeft}
        onClick={() => onSelect(shift(month, -1))}
      />
      <select
        aria-label="Mes"
        value={month}
        onChange={(event) => onSelect(event.target.value)}
        className="border-line bg-surface h-11 min-w-0 flex-1 rounded-xl border px-3 text-base font-semibold sm:flex-none"
      >
        {MONTH_NUMBERS.map((option) => `${year}-${option}`).map((option) => (
          <option key={option} value={option} disabled={option > currentMonth}>
            {describe(option)}
          </option>
        ))}
      </select>
      <select
        aria-label="Año"
        value={year}
        onChange={(event) => selectYear(event.target.value)}
        className="border-line bg-surface h-11 rounded-xl border px-3 text-base font-semibold"
      >
        {selectableYears(year, currentMonth, savedMonths).map((option) => (
          <option key={option}>{option}</option>
        ))}
      </select>
      <ArrowButton
        label="Mes siguiente"
        icon={ChevronRight}
        disabled={month >= currentMonth}
        onClick={() => onSelect(shift(month, 1))}
      />
    </div>
  )
}

function ArrowButton({
  label,
  icon: Icon,
  ...props
}: {
  label: string
  icon: typeof ChevronLeft
  disabled?: boolean
  onClick: () => void
}) {
  return (
    <button
      aria-label={label}
      className="border-line bg-surface hover:bg-field hidden size-11 shrink-0 place-items-center rounded-xl border disabled:opacity-40 sm:grid"
      {...props}
    >
      <Icon aria-hidden className="size-5" />
    </button>
  )
}

/** Newest first, back to the oldest saved month. */
function selectableYears(
  selected: string,
  currentMonth: string,
  savedMonths: MonthStatus[]
): number[] {
  const last = Number(currentMonth.slice(0, 4))
  const first = Math.min(
    last - PAST_YEARS,
    Number(selected),
    ...savedMonths.map(({ month }) => Number(month.slice(0, 4)))
  )
  return Array.from({ length: last - first + 1 }, (_, index) => last - index)
}

function shift(month: string, months: number): string {
  const date = new Date(`${month}-01T00:00:00Z`)
  date.setUTCMonth(date.getUTCMonth() + months)
  return date.toISOString().slice(0, 7)
}
