'use client'

import { useEffect, useState, useTransition } from 'react'
import { saveMonth, settleMonth } from '@/app/actions'
import { calculateBalance } from '@/modules/expenses/application/calculateBalance'
import type { ImportIssue } from '@/modules/expenses/application/importKeepNote'
import type { SavedMonth } from '@/modules/expenses/application/ListMonths'
import type { CategoryId } from '@/modules/expenses/domain/Category'
import {
  emptySheet,
  type ExpenseSheet,
  isSameSheet,
} from '@/modules/expenses/domain/ExpenseSheet'
import type { PersonId } from '@/modules/expenses/domain/Person'
import CategoryList from './CategoryList'
import ConfirmSaveDialog from './ConfirmSaveDialog'
import KeepImporter from './KeepImporter'
import MonthSummary from './MonthSummary'
import SaveBar from './SaveBar'

interface MonthEditorProps {
  month: string
  saved: SavedMonth | null
  onChangesPending: (hasChanges: boolean) => void
}

interface Confirmation {
  alreadyExists: boolean
  leftOut: ImportIssue[]
}

export default function MonthEditor({
  month,
  saved,
  onChangesPending,
}: MonthEditorProps) {
  const [sheet, setSheet] = useState(saved?.sheet ?? emptySheet)
  const [savedSheet, setSavedSheet] = useState(sheet)
  const [note, setNote] = useState(saved?.note ?? null)
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null)
  const [error, setError] = useState('')
  const [isPending, startTransition] = useTransition()

  const { balance, issues } = calculateBalance(sheet)
  const hasChanges = !isSameSheet(sheet, savedSheet)

  useEffect(() => {
    onChangesPending(hasChanges)
  }, [hasChanges, onChangesPending])

  const handleImport = (imported: ExpenseSheet, importedNote: string) => {
    setSheet(imported)
    setNote(importedNote)
    setError('')
  }

  const handleChange = (
    person: PersonId,
    category: CategoryId,
    text: string
  ) => {
    setSheet((previous) => ({
      ...previous,
      [person]: { ...previous[person], [category]: text },
    }))
    setError('')
  }

  const handleSave = (confirmed: boolean) =>
    startTransition(async () => {
      setError('')
      const result = await saveMonth({ month, sheet, note, confirmed }).catch(
        () => ({ status: 'failed' }) as const
      )
      setConfirmation(result.status === 'needs-confirmation' ? result : null)
      if (result.status === 'saved') setSavedSheet(sheet)
      if (result.status === 'empty') setError('No hay ningún gasto.')
      if (result.status === 'failed') {
        setError('No se ha podido guardar. Inténtalo de nuevo.')
      }
    })

  const handleSettle = (isPaid: boolean) =>
    startTransition(async () => {
      const isDone = await settleMonth(month, isPaid).catch(() => false)
      setError(isDone ? '' : 'No se ha podido guardar el pago.')
    })

  return (
    <div className="space-y-6">
      <MonthSummary
        balance={balance}
        saved={saved}
        hasChanges={hasChanges}
        isPending={isPending}
        onSettle={handleSettle}
      />
      <KeepImporter startsOpen={!saved} onImport={handleImport} />
      <CategoryList
        sheet={sheet}
        balance={balance}
        issues={issues}
        onChange={handleChange}
      />
      <SaveBar
        month={month}
        balance={balance}
        payment={saved?.payment ?? null}
        hasChanges={hasChanges}
        isPending={isPending}
        error={error}
        onSave={() => handleSave(false)}
      />
      {confirmation && (
        <ConfirmSaveDialog
          month={month}
          alreadyExists={confirmation.alreadyExists}
          leftOut={confirmation.leftOut}
          isPending={isPending}
          onConfirm={() => handleSave(true)}
          onCancel={() => setConfirmation(null)}
        />
      )}
    </div>
  )
}
