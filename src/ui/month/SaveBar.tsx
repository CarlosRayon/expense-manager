import type { Debt } from '@/modules/expenses/application/ListMonths'
import type { MonthlyBalance } from '@/modules/expenses/domain/MonthlyBalance'
import { formatCents, formatMonth, nameOf } from '@/ui/format'
import { currentDebt } from './debt'

interface SaveBarProps {
  month: string
  balance: MonthlyBalance
  payment: Debt | null
  hasChanges: boolean
  isPending: boolean
  error: string
  onSave: () => void
}

/** Always in sight while there is something to save. */
export default function SaveBar({
  month,
  balance,
  payment,
  hasChanges,
  isPending,
  error,
  onSave,
}: SaveBarProps) {
  if (!hasChanges && !error) return null
  const debt = currentDebt(balance, payment)

  return (
    <div className="border-line bg-surface fixed inset-x-0 bottom-0 z-10 border-t pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_16px_rgb(0_0_0/0.08)]">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 md:px-8">
        <div className="min-w-0">
          <p className="font-semibold">
            {debt
              ? `${nameOf(debt.from)} debe ${formatCents(debt.amount.cents)}`
              : 'Nadie debe nada'}
          </p>
          {error ? (
            <p role="alert" className="text-bad text-sm">
              {error}
            </p>
          ) : (
            <p className="text-muted text-sm">
              Sin guardar en {formatMonth(month)}
            </p>
          )}
        </div>
        {hasChanges && (
          <button
            onClick={onSave}
            disabled={isPending}
            className="button-primary shrink-0"
          >
            {isPending ? 'Guardando…' : 'Guardar mes'}
          </button>
        )}
      </div>
    </div>
  )
}
