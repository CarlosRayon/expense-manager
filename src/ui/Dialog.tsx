'use client'

import { X } from 'lucide-react'
import { type ReactNode, type RefObject, useEffect, useId } from 'react'

interface DialogProps {
  /** To close it from inside: ref.current?.close() */
  ref: RefObject<HTMLDialogElement | null>
  title: string
  /** For long forms. */
  isFullScreenOnPhones?: boolean
  onClose: () => void
  children: ReactNode
}

const SMALL =
  'm-auto w-[calc(100%-2rem)] max-w-md rounded-2xl border p-5 sm:p-6'
const FULL_SCREEN_ON_PHONES =
  'm-0 h-dvh max-h-none w-full max-w-none overflow-y-auto px-5 pt-[calc(1.25rem+env(safe-area-inset-top))] pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:m-auto sm:h-fit sm:max-h-[calc(100dvh-2rem)] sm:max-w-lg sm:rounded-2xl sm:border sm:p-6'

/** A window over the page, for a single thing. */
export default function Dialog({
  ref,
  title,
  isFullScreenOnPhones = false,
  onClose,
  children,
}: DialogProps) {
  const titleId = useId()

  useEffect(() => {
    ref.current?.showModal()
  }, [ref])

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      aria-labelledby={titleId}
      className={`bg-surface text-ink border-line backdrop:bg-black/50 ${isFullScreenOnPhones ? FULL_SCREEN_ON_PHONES : SMALL}`}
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
