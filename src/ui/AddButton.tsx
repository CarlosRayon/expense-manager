import { Plus } from 'lucide-react'
import type { ReactNode } from 'react'

/** The main action of a section, always at hand over the page. */
export default function AddButton({
  onClick,
  children,
}: {
  onClick: () => void
  children: ReactNode
}) {
  return (
    <button
      onClick={onClick}
      className="button-primary fixed right-4 bottom-[calc(5rem+env(safe-area-inset-bottom))] z-10 min-h-14 rounded-2xl shadow-lg md:right-8 md:bottom-4"
    >
      <Plus aria-hidden className="size-5" />
      {children}
    </button>
  )
}
