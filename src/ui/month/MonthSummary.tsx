'use client'

import { Check, Clock, Undo2 } from 'lucide-react'
import { useState } from 'react'
import type { SettleResult } from '@/modules/expenses/application/SettleFromDevice'
import type { MonthlyAccount } from '@/modules/expenses/domain/MonthlyAccount'
import { JOINT_ACCOUNT, PAYERS } from '@/modules/expenses/domain/Payer'
import { PEOPLE } from '@/modules/expenses/domain/Person'
import { formatCents, nameOf } from '@/ui/format'
import { useLedger } from '@/ui/ledger/LedgerProvider'
import SplitBar, { PAYER_FILL } from './SplitBar'

const PROBLEMS: Record<Exclude<SettleResult, 'done'>, string> = {
  changed:
    'Acaban de llegar cambios y el importe ya no es el mismo. Revísalo y vuelve a intentarlo.',
  offline: 'Para esto hace falta conexión. Inténtalo cuando la tengas.',
  'logged-out': 'Tu sesión ha caducado. Vuelve a entrar.',
  failed: 'No se ha podido guardar el pago. Inténtalo de nuevo.',
}

export default function MonthSummary({ account }: { account: MonthlyAccount }) {
  const { settle, sync } = useLedger()
  const [isPending, setIsPending] = useState(false)
  const [problem, setProblem] = useState<keyof typeof PROBLEMS | null>(null)

  const { month, payment } = account
  const balance = account.balance()
  const debt = account.outstanding()

  // The connection may be back, or the other person may have just paid.
  const isStillTrue =
    problem !== null &&
    (problem !== 'offline' || sync === 'offline') &&
    (problem !== 'changed' || debt !== null)

  const handleSettle = async () => {
    setIsPending(true)
    setProblem(null)
    const isPaid = debt !== null
    const result = await settle({ month, isPaid, expected: debt }).catch(
      () => 'failed' as const
    )
    setIsPending(false)
    if (result !== 'done') setProblem(result)
  }

  const total = balance.total.cents
  const positiveTotal = PAYERS.reduce(
    (sum, { id }) => sum + Math.max(balance.paid[id].cents, 0),
    0
  )

  return (
    <section
      aria-label="Resumen del mes"
      className="card grid gap-8 p-6 md:grid-cols-2 md:p-8"
    >
      <div className="flex flex-col items-start">
        {(debt || payment) && <StatusPill isSettled={debt === null} />}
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
            {nameOf(payment.from)} ya pagó {formatCents(payment.amount.cents)} a{' '}
            {nameOf(payment.to)}.
          </p>
        )}
        {(debt || payment) && (
          <button
            onClick={handleSettle}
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
        <p role="alert" className="text-bad mt-2 text-sm empty:hidden">
          {isStillTrue && PROBLEMS[problem]}
        </p>
      </div>

      <div className="md:border-line md:border-l md:pl-8">
        <dl className="flex justify-between gap-4">
          <div>
            <dt className="text-muted">Gasto del mes</dt>
            <dd className="text-2xl font-semibold">{formatCents(total)}</dd>
          </div>
          <div className="text-right">
            <dt className="text-muted">Le toca a cada uno</dt>
            <dd className="text-2xl font-semibold">
              {formatCents(balance.shared.cents / 2)}
            </dd>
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
                className={`size-3 rounded-full ${PAYER_FILL[id]}`}
              />
              <dt>{name} ha pagado</dt>
              <dd className="ml-auto font-semibold tabular-nums">
                {formatCents(balance.paid[id].cents)}
              </dd>
            </div>
          ))}
          {balance.paid.comun.cents !== 0 && (
            <div className="flex items-center gap-2">
              <span
                aria-hidden
                className={`size-3 rounded-full ${PAYER_FILL.comun}`}
              />
              <dt>
                {JOINT_ACCOUNT.name}{' '}
                <span className="text-muted text-sm">(no se reparte)</span>
              </dt>
              <dd className="ml-auto font-semibold tabular-nums">
                {formatCents(balance.paid.comun.cents)}
              </dd>
            </div>
          )}
        </dl>
      </div>
    </section>
  )
}

function StatusPill({ isSettled }: { isSettled: boolean }) {
  const [Icon, text, colors] = isSettled
    ? [Check, 'Saldado', 'bg-good-surface text-good']
    : [Clock, 'Pendiente de pago', 'bg-warn-surface text-warn']

  return (
    <p
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-medium ${colors}`}
    >
      <Icon aria-hidden className="size-4" />
      {text}
    </p>
  )
}
