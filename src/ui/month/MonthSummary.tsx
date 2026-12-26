import { Check, CircleDashed, Clock, Undo2 } from 'lucide-react'
import type { SavedMonth } from '@/modules/expenses/application/ListMonths'
import type { MonthlyBalance } from '@/modules/expenses/domain/MonthlyBalance'
import { PEOPLE } from '@/modules/expenses/domain/Person'
import { formatCents, nameOf } from '@/ui/format'
import { currentDebt } from './debt'
import SplitBar, { PERSON_FILL } from './SplitBar'

interface MonthSummaryProps {
  balance: MonthlyBalance
  saved: SavedMonth | null
  hasChanges: boolean
  isPending: boolean
  onSettle: (isPaid: boolean) => void
}

export default function MonthSummary({
  balance,
  saved,
  hasChanges,
  isPending,
  onSettle,
}: MonthSummaryProps) {
  const payment = saved?.payment ?? null
  const debt = currentDebt(balance, payment)
  const total = balance.total.cents
  const positiveTotal = PEOPLE.reduce(
    (sum, { id }) => sum + Math.max(balance.paid[id].cents, 0),
    0
  )

  return (
    <section
      aria-label="Resumen del mes"
      className="card grid gap-8 p-6 md:grid-cols-2 md:p-8"
    >
      <div className="flex flex-col items-start">
        <StatusPill
          isSaved={saved !== null && !hasChanges}
          isSettled={debt === null}
        />
        <p className="mt-4 text-lg font-medium">
          {debt
            ? `${nameOf(debt.from)} debe a ${nameOf(debt.to)}`
            : payment
              ? 'Cuentas saldadas'
              : total === 0
                ? 'Todavía no hay gastos'
                : 'Nadie debe nada'}
        </p>
        <p className="text-5xl font-bold tracking-tight sm:text-6xl">
          {formatCents(debt?.amount.cents ?? 0)}
        </p>
        {payment && (
          <p className="text-muted mt-2">
            {nameOf(payment.from)} ya pagó {formatCents(payment.cents)} a{' '}
            {nameOf(payment.to)}.
          </p>
        )}
        {saved && !hasChanges && (debt || payment) && (
          <button
            onClick={() => onSettle(debt !== null)}
            disabled={isPending}
            className="button-secondary mt-5"
          >
            {debt ? (
              <Check aria-hidden className="size-4" />
            ) : (
              <Undo2 aria-hidden className="size-4" />
            )}
            {debt ? 'Marcar como pagado' : 'Deshacer pago'}
          </button>
        )}
      </div>

      <div className="md:border-line md:border-l md:pl-8">
        <dl className="flex justify-between gap-4">
          <div>
            <dt className="text-muted">Gasto del mes</dt>
            <dd className="text-2xl font-semibold">{formatCents(total)}</dd>
          </div>
          <div className="text-right">
            <dt className="text-muted">Le toca a cada uno</dt>
            <dd className="text-2xl font-semibold">{formatCents(total / 2)}</dd>
          </div>
        </dl>
        <SplitBar
          paid={balance.paid}
          fullWidthCents={positiveTotal}
          className="bg-field mt-6 h-3 rounded-full"
        />
        <dl className="mt-4 space-y-2">
          {PEOPLE.map(({ id, name }) => (
            <div key={id} className="flex items-center gap-2">
              <span
                aria-hidden
                className={`size-3 rounded-full ${PERSON_FILL[id]}`}
              />
              <dt>{name} ha pagado</dt>
              <dd className="ml-auto font-semibold tabular-nums">
                {formatCents(balance.paid[id].cents)}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  )
}

function StatusPill({
  isSaved,
  isSettled,
}: {
  isSaved: boolean
  isSettled: boolean
}) {
  const [Icon, text, colors] = !isSaved
    ? [CircleDashed, 'Sin guardar', 'bg-field text-muted']
    : isSettled
      ? [Check, 'Saldado', 'bg-good-surface text-good']
      : [Clock, 'Pendiente de pago', 'bg-warn-surface text-warn']

  return (
    <p
      role="status"
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-medium ${colors}`}
    >
      <Icon aria-hidden className="size-4" />
      {text}
    </p>
  )
}
