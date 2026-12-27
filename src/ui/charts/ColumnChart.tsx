import { formatWholeNumber } from '@/ui/format'
import { axisTicks } from './axis'

export interface Column {
  id: string
  /** Under the column. The short one is for phones. */
  label: { short: string; long: string }
  /** Under the label. */
  detail?: string
  /** On phones it would run into the next one. */
  isDetailOnlyWide?: boolean
  cents: number
  /** soft: incomplete. missing: nothing was written down. */
  look: 'normal' | 'soft' | 'missing' | 'disabled'
  /** What a screen reader says. */
  description: string
}

interface ColumnChartProps {
  title: string
  columns: Column[]
  /** Draws its line, and the axis. Without it each column has its amount. */
  averageCents?: number
  selectedId?: string | null
  onSelect: (id: string) => void
  /** With a mouse it is enough to go over a column. */
  onPreview?: (id: string | null) => void
}

export const AVERAGE_LINE =
  'h-[1.5px] bg-[repeating-linear-gradient(90deg,var(--muted)_0_6px,transparent_6px_10px)]'

export default function ColumnChart({
  title,
  columns,
  averageCents,
  selectedId,
  onSelect,
  onPreview,
}: ColumnChartProps) {
  const hasAxis = averageCents !== undefined
  const largest = Math.max(...columns.map(({ cents }) => cents), 0)
  const ticks = hasAxis ? axisTicks(largest) : [0]
  const top = hasAxis ? ticks.at(-1)! : Math.max(largest, 1)
  /** Refunds can leave a month below zero, but a column cannot. */
  const heightOf = (cents: number) => `${(Math.max(cents, 0) / top) * 100}%`

  return (
    <div
      className={`grid grid-cols-[auto_minmax(0,1fr)] gap-y-1.5 ${hasAxis ? 'gap-x-2 pt-3' : 'pt-8'}`}
    >
      <div
        aria-hidden
        className="text-muted relative text-right text-xs tabular-nums"
      >
        {hasAxis && (
          <>
            <span className="invisible">{formatWholeNumber(top)}</span>
            {ticks.map((tick) => (
              <span
                key={tick}
                style={{ bottom: heightOf(tick) }}
                className="absolute right-0 translate-y-1/2"
              >
                {formatWholeNumber(tick)}
              </span>
            ))}
          </>
        )}
      </div>
      <div className="relative h-44 md:h-56">
        {ticks.map((tick) => (
          <div
            key={tick}
            style={{ bottom: heightOf(tick) }}
            className="border-line absolute inset-x-0 border-b"
          />
        ))}
        <ul aria-label={title} className="absolute inset-0 flex">
          {columns.map(({ id, cents, look, description }) => (
            <li key={id} className="relative flex-1">
              <button
                onClick={() => onSelect(id)}
                // After a touch, phones act as if a mouse had stayed there.
                onPointerEnter={() => {
                  if (matchMedia('(hover: hover)').matches) onPreview?.(id)
                }}
                onPointerLeave={() => onPreview?.(null)}
                disabled={look === 'disabled'}
                aria-label={description}
                aria-pressed={
                  selectedId === undefined ? undefined : id === selectedId
                }
                // Also over its label, to make it easy to touch.
                className="group absolute inset-x-0 top-0 -bottom-6 rounded-lg pb-6"
              >
                <span className="flex h-full flex-col items-center justify-end">
                  {look === 'missing' && (
                    <span className="text-muted text-xs">–</span>
                  )}
                  <span
                    style={{ height: heightOf(cents) }}
                    className={`relative w-3/5 max-w-6 rounded-t transition-[height] duration-300 motion-reduce:transition-none ${id === selectedId ? 'bg-ink' : `group-hover:bg-ink ${look === 'soft' ? 'bg-bar-soft' : 'bg-bar'}`}`}
                  >
                    {!hasAxis && (
                      <span className="absolute bottom-full left-1/2 -translate-x-1/2 pb-1 text-xs font-semibold sm:text-sm">
                        {formatWholeNumber(cents)}
                      </span>
                    )}
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>
        {hasAxis && (
          <div
            style={{ bottom: heightOf(averageCents) }}
            className={`pointer-events-none absolute inset-x-0 ${AVERAGE_LINE}`}
          />
        )}
      </div>
      <div
        aria-hidden
        className="text-muted col-start-2 flex text-center text-xs"
      >
        {columns.map(({ id, label, detail, isDetailOnlyWide }) => (
          <div key={id} className="w-0 flex-1">
            <p className={id === selectedId ? 'text-ink font-bold' : ''}>
              <span className="md:hidden">{label.short}</span>
              <span className="hidden md:inline">{label.long}</span>
            </p>
            {detail && (
              <p className={isDetailOnlyWide ? 'hidden md:block' : ''}>
                {detail}
              </p>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
