'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useState, useTransition } from 'react'
import type { SavedMonth } from '@/modules/expenses/application/ListMonths'
import { formatMonth } from '@/ui/format'
import MonthEditor from './MonthEditor'
import MonthPicker, { type MonthStatus } from './MonthPicker'

interface MonthViewProps {
  month: string
  currentMonth: string
  /** The accounts of the month, if they were saved. */
  saved: SavedMonth | null
  savedMonths: MonthStatus[]
}

export default function MonthView({
  month,
  currentMonth,
  saved,
  savedMonths,
}: MonthViewProps) {
  const router = useRouter()
  const [hasChanges, setHasChanges] = useState(false)
  const [isPending, startTransition] = useTransition()

  useEffect(() => {
    if (!hasChanges) return
    const warn = (event: BeforeUnloadEvent) => event.preventDefault()
    addEventListener('beforeunload', warn)
    return () => removeEventListener('beforeunload', warn)
  }, [hasChanges])

  const handleSelect = (target: string) => {
    // A draft follows the user between months that have nothing saved.
    const keepsDraft =
      !saved && !savedMonths.some(({ month }) => month === target)
    if (
      hasChanges &&
      !keepsDraft &&
      !confirm(
        `Hay cambios sin guardar en ${formatMonth(month)}. ¿Quieres descartarlos?`
      )
    ) {
      return
    }
    startTransition(() => router.push(`/?mes=${target}`, { scroll: false }))
  }

  return (
    <>
      <MonthPicker
        month={month}
        currentMonth={currentMonth}
        savedMonths={savedMonths}
        onSelect={handleSelect}
      />
      <div
        aria-busy={isPending}
        className="transition-opacity aria-busy:opacity-50"
      >
        <MonthEditor
          key={saved?.month ?? 'draft'}
          month={month}
          saved={saved}
          onChangesPending={setHasChanges}
        />
      </div>
    </>
  )
}
