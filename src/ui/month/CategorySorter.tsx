'use client'

import { ArrowDown, ArrowUp, GripVertical } from 'lucide-react'
import { type PointerEvent, useRef, useState } from 'react'
import type { CategoryId } from '@/modules/expenses/domain/Category'
import { hasOriginalOrder } from '@/modules/expenses/domain/CategoryLayout'
import { CATEGORY_ICONS } from '@/ui/categoryIcons'
import { arrangeCategories, useCategoryLayout } from '@/ui/categoryLayout'
import Dialog from '@/ui/Dialog'
import { labelOf } from '@/ui/format'

interface Drag {
  pointerId: number
  from: number
  /** Where it would be left now. */
  to: number
  /** Where in the list it was taken from. */
  start: number
  offset: number
  rowHeight: number
}

/**
 * Apart from the list of the month: dragging there would be mistaken for going
 * down the page. Every change is kept at once.
 */
export default function CategorySorter({ onClose }: { onClose: () => void }) {
  const layout = useCategoryLayout()
  const { order } = layout
  const dialog = useRef<HTMLDialogElement>(null)
  const list = useRef<HTMLUListElement>(null)
  const [drag, setDrag] = useState<Drag | null>(null)
  const [news, setNews] = useState('')

  const move = (id: CategoryId, position: number) => {
    if (position < 0 || position >= order.length) return
    arrangeCategories().move(id, position)
    setNews(`${labelOf(id)}, posición ${position + 1} de ${order.length}`)
  }

  /** Inside the list, so that it also counts what has been scrolled. */
  const heightOf = ({ clientY }: PointerEvent) =>
    clientY - list.current!.getBoundingClientRect().top

  const follow = (event: PointerEvent, drag: Drag): Drag => {
    const { from, start, rowHeight } = drag
    const top = -from * rowHeight
    const bottom = (order.length - 1 - from) * rowHeight
    const offset = Math.min(Math.max(heightOf(event) - start, top), bottom)
    return { ...drag, offset, to: from + Math.round(offset / rowHeight) }
  }

  const handleDown = (event: PointerEvent<HTMLElement>, from: number) => {
    if (drag || event.button !== 0) return
    event.currentTarget.setPointerCapture(event.pointerId)
    setDrag({
      pointerId: event.pointerId,
      from,
      to: from,
      start: heightOf(event),
      offset: 0,
      rowHeight: list.current!.clientHeight / order.length,
    })
  }

  const handleMove = (event: PointerEvent) => {
    if (drag?.pointerId !== event.pointerId) return
    const next = follow(event, drag)
    if (next.to !== drag.to) {
      list.current!.children[next.to].scrollIntoView({ block: 'nearest' })
    }
    setDrag(next)
  }

  const handleUp = (event: PointerEvent, id: CategoryId) => {
    if (drag?.pointerId !== event.pointerId) return
    const { from, to } = follow(event, drag)
    if (to !== from) move(id, to)
    setDrag(null)
  }

  return (
    <Dialog
      ref={dialog}
      title="Ordenar conceptos"
      isFullScreenOnPhones
      onClose={onClose}
    >
      <p className="text-muted mt-1 text-sm">
        Arrastra cada uno por su asa o usa las flechas. El orden se guarda solo
        en este dispositivo.
      </p>
      <ul
        ref={list}
        className={`border-line divide-line mt-4 divide-y rounded-xl border ${drag ? 'select-none' : ''}`}
      >
        {order.map((id, index) => {
          const Icon = CATEGORY_ICONS[id]
          const isDragged = drag?.from === index
          return (
            <li
              key={id}
              // The places only change when it is left: until then the rows
              // are painted somewhere else.
              style={drag ? { translate: `0 ${shiftOf(index, drag)}px` } : {}}
              className={`flex scroll-my-14 items-center ${
                isDragged
                  ? 'bg-field relative z-10 rounded-xl shadow-lg'
                  : drag
                    ? 'transition-[translate] motion-reduce:transition-none'
                    : ''
              }`}
            >
              <span
                aria-hidden
                data-handle
                onPointerDown={(event) => handleDown(event, index)}
                onPointerMove={handleMove}
                onPointerUp={(event) => handleUp(event, id)}
                onPointerCancel={() => setDrag(null)}
                className={`text-muted hover:text-ink grid size-11 shrink-0 touch-none place-items-center select-none ${isDragged ? 'cursor-grabbing' : 'cursor-grab'}`}
              >
                <GripVertical className="size-5" />
              </span>
              <Icon aria-hidden className="size-5 shrink-0" />
              <span className="ml-3 min-w-0 flex-1 truncate font-medium">
                {labelOf(id)}
              </span>
              <StepButton
                label={`Subir ${labelOf(id)}`}
                icon={ArrowUp}
                isAtEnd={index === 0}
                onClick={() => move(id, index - 1)}
              />
              <StepButton
                label={`Bajar ${labelOf(id)}`}
                icon={ArrowDown}
                isAtEnd={index === order.length - 1}
                onClick={() => move(id, index + 1)}
              />
            </li>
          )
        })}
      </ul>
      <p role="status" className="sr-only">
        {news}
      </p>
      <div className="mt-5 flex gap-3">
        <button
          type="button"
          onClick={() => {
            arrangeCategories().restoreOrder()
            setNews('Orden original')
          }}
          disabled={hasOriginalOrder(layout)}
          className="button-secondary"
        >
          Orden original
        </button>
        <button
          type="button"
          onClick={() => dialog.current?.close()}
          className="button-primary flex-1"
        >
          Listo
        </button>
      </div>
    </Dialog>
  )
}

/** The dragged one follows the finger and the others make room for it. */
function shiftOf(index: number, { from, to, offset, rowHeight }: Drag) {
  if (index === from) return offset
  if (index > from && index <= to) return -rowHeight
  if (index < from && index >= to) return rowHeight
  return 0
}

function StepButton({
  label,
  icon: Icon,
  isAtEnd,
  onClick,
}: {
  label: string
  icon: typeof ArrowUp
  isAtEnd: boolean
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      // Not disabled: it would lose the focus on reaching the end.
      aria-disabled={isAtEnd}
      className="text-muted hover:text-ink aria-disabled:hover:text-muted grid size-11 shrink-0 place-items-center rounded-xl aria-disabled:opacity-35"
    >
      <Icon aria-hidden className="size-5" />
    </button>
  )
}
