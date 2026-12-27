import { Clock } from 'lucide-react'
import type { Month } from '@/modules/expenses/domain/Month'
import type { MonthlyAccount } from '@/modules/expenses/domain/MonthlyAccount'
import { formatMonth } from '@/ui/format'

interface PendingMonthsProps {
  accounts: MonthlyAccount[]
  before: Month
  onSelect: (month: Month) => void
}

/** Reminds of the earlier months that nobody has paid yet. */
export default function PendingMonths({
  accounts,
  before,
  onSelect,
}: PendingMonthsProps) {
  const pending = accounts
    .filter(
      (account) =>
        account.month.toString() < before.toString() && account.outstanding()
    )
    .sort((one, other) =>
      one.month.toString() < other.month.toString() ? 1 : -1
    )
  if (pending.length === 0) return null

  return (
    <div className="bg-warn-surface text-warn flex flex-wrap items-center gap-x-3 gap-y-2 rounded-xl px-4 py-2">
      <Clock aria-hidden className="size-4" />
      <p>Pendiente de pago:</p>
      {pending.map(({ month }) => (
        <button
          key={month.toString()}
          onClick={() => onSelect(month)}
          className="min-h-11 font-semibold underline"
        >
          {formatMonth(month.toString())}
        </button>
      ))}
    </div>
  )
}
