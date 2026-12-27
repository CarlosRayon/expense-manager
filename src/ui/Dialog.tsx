'use client'

import { X } from 'lucide-react'
import { type ReactNode, type RefObject, useEffect, useId } from 'react'

interface DialogProps {
  /** To close it from inside: ref.current?.close() */
  ref: RefObject<HTMLDialogElement | null>
  title: string
  onClose: () => void
  children: ReactNode
}

/** A small window over the page, for a single thing. */
export default function Dialog({ ref, title, onClose, children }: DialogProps) {
  const titleId = useId()

  useEffect(() => {
    ref.current?.showModal()
  }, [ref])

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      aria-labelledby={titleId}
      className="bg-surface text-ink border-line m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl border p-5 backdrop:bg-black/50 sm:p-6"
    >
      <div className="flex items-center justify-between gap-2">
        <h2 id={titleId} className="text-xl font-bold">
          {title}
        </h2>
        <button
          type="button"
          onClick={() => ref.current?.close()}
          aria-label="Cerrar"
          className="text-muted hover:bg-field hover:text-ink -mr-2 grid size-11 shrink-0 place-items-center rounded-xl"
        >
          <X aria-hidden className="size-5" />
        </button>
      </div>
      {children}
    </dialog>
  )
}
