import type { SpendingReport } from '@/modules/expenses/application/spendingReport'
import { PAYERS } from '@/modules/expenses/domain/Payer'
import { formatCents, nameOf } from '@/ui/format'
import SplitBar, { PAYER_FILL } from '@/ui/SplitBar'

interface PayersCardProps {
  report: SpendingReport
  /** What one owes to the other is of the whole month, not of a category. */
  isEverything: boolean
}

export default function PayersCard({ report, isEverything }: PayersCardProps) {
  const { paid, countedMonths } = report
  const payers = PAYERS.filter(({ id }) => paid[id].cents !== 0)
  const total = payers.reduce(
    (sum, { id }) => sum + Math.max(paid[id].cents, 0),
    0
  )
  if (total === 0) return null

  return (
    <section aria-labelledby="payers-title" className="card p-5 md:p-8">
      <h2 id="payers-title" className="text-xl font-bold">
        Quién adelanta el dinero
      </h2>
      <p className="text-muted mt-0.5 text-sm">
        {countedMonths === 1
          ? 'Total de un mes'
          : `Total de ${countedMonths} meses`}
      </p>
      <SplitBar paid={paid} fullWidthCents={total} className="mt-5 h-3" />
      <dl className="mt-4 space-y-2">
        {payers.map(({ id, name }) => (
          <div key={id} className="flex items-baseline gap-2">
            <span
              aria-hidden
              className={`size-3 rounded-full ${PAYER_FILL[id]}`}
            />
            <dt>{name}</dt>
            <dd className="ml-auto flex items-baseline gap-3 tabular-nums">
              <span className="text-muted text-sm">
                {formatShare(paid[id].cents / total)}
              </span>
              <span className="font-semibold">
                {formatCents(paid[id].cents)}
              </span>
            </dd>
          </div>
        ))}
      </dl>
      {isEverything && <Settling report={report} />}
    </section>
  )
}

function Settling({
  report: { paid, settled, pending },
}: {
  report: SpendingReport
}) {
  if (!settled && !pending) return null
  const each = paid.carlos.add(paid.ines).dividedBy(2)

  return (
    <p className="border-line mt-4 border-t pt-4">
      {settled && (
        <>
          {nameOf(settled.from)} ha pagado a {nameOf(settled.to)}{' '}
          <strong>{formatCents(settled.amount.cents)}</strong> para
          igualar.{' '}
        </>
      )}
      {pending ? (
        <>
          {nameOf(pending.from)} todavía debe a {nameOf(pending.to)}{' '}
          <strong>{formatCents(pending.amount.cents)}</strong>.
        </>
      ) : (
        <>Al final cada uno ha puesto {formatCents(each.cents)}.</>
      )}
    </p>
  )
}

const formatShare = (share: number) =>
  share > 0 && share < 0.01 ? 'menos del 1 %' : `${Math.round(share * 100)} %`
