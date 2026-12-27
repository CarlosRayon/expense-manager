import type { Paid } from '@/modules/expenses/domain/MonthlyBalance'
import { PAYERS, type PayerId } from '@/modules/expenses/domain/Payer'
import { formatCents } from '@/ui/format'

export const PAYER_FILL: Record<PayerId, string> = {
  carlos: 'bg-carlos',
  ines: 'bg-ines',
  comun: 'bg-comun',
}

interface SplitBarProps {
  paid: Paid
  /** Amount in cents that fills the whole width. */
  fullWidthCents: number
  className: string
}

/** How much each one paid. Amounts are always written next to it. */
export default function SplitBar({
  paid,
  fullWidthCents,
  className,
}: SplitBarProps) {
  const parts = PAYERS.filter(({ id }) => paid[id].cents > 0)

  return (
    <div aria-hidden className={`flex gap-0.5 ${className}`}>
      {parts.map(({ id, name }) => (
        <div
          key={id}
          title={`${name}: ${formatCents(paid[id].cents)}`}
          style={{ width: `${(paid[id].cents / fullWidthCents) * 100}%` }}
          className={`h-full min-w-1 rounded-full transition-[width] duration-300 motion-reduce:transition-none ${PAYER_FILL[id]}`}
        />
      ))}
    </div>
  )
}
