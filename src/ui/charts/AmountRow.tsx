import { ChevronRight, type LucideIcon } from 'lucide-react'
import { formatCents } from '@/ui/format'

interface AmountRowProps {
  icon?: LucideIcon
  name: string
  note?: string | null
  cents: number
  /** Amount in cents that fills the whole width. */
  fullWidthCents: number
  isMuted?: boolean
  onClick?: () => void
}

/** A name, its amount and a bar to compare it with the others. */
export default function AmountRow({
  icon: Icon,
  name,
  note,
  cents,
  fullWidthCents,
  isMuted = false,
  onClick,
}: AmountRowProps) {
  const content = (
    <>
      {Icon && (
        <span className="bg-field grid size-10 shrink-0 place-items-center rounded-xl">
          <Icon aria-hidden className="size-5" />
        </span>
      )}
      <span className="min-w-0 flex-1">
        <span className="flex items-baseline justify-between gap-3">
          <span
            className={`truncate ${isMuted ? 'text-muted' : 'font-semibold'}`}
          >
            {name}
          </span>
          <span className="font-semibold tabular-nums">
            {formatCents(cents)}
          </span>
        </span>
        {note && <span className="text-muted block text-sm">{note}</span>}
        <span
          aria-hidden
          style={{ width: `${Math.max(cents / fullWidthCents, 0) * 100}%` }}
          className={`mt-2 block h-2 rounded-r ${isMuted ? 'bg-bar-soft' : 'bg-bar'}`}
        />
      </span>
      {onClick && (
        <ChevronRight aria-hidden className="text-muted size-5 shrink-0" />
      )}
    </>
  )
  const layout = 'flex w-full items-center gap-3 py-3 text-left'
  return onClick ? (
    <button onClick={onClick} className={`${layout} hover:bg-field`}>
      {content}
    </button>
  ) : (
    <div className={layout}>{content}</div>
  )
}
