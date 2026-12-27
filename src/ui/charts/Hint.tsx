import { Pointer } from 'lucide-react'
import type { ReactNode } from 'react'

/** What can be touched in a chart. */
export default function Hint({ children }: { children: ReactNode }) {
  return (
    <p className="text-muted flex items-center gap-2 text-sm">
      <Pointer aria-hidden className="size-4 shrink-0" />
      {children}
    </p>
  )
}
