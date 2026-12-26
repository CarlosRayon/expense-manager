'use client'

import { useState } from 'react'
import {
  calculateBalance,
  type CalculatedBalance,
} from '@/modules/expenses/application/calculateBalance'
import type { SavedMonth } from '@/modules/expenses/application/ListMonths'
import type { CategoryId } from '@/modules/expenses/domain/Category'
import {
  emptySheet,
  type ExpenseSheet,
} from '@/modules/expenses/domain/ExpenseSheet'
import type { PersonId } from '@/modules/expenses/domain/Person'
import ExpenseForm from '@/ui/ExpenseForm'
import KeepImporter from '@/ui/KeepImporter'
import Results from '@/ui/Results'
import SaveMonth from '@/ui/SaveMonth'

interface MonthlyCalculatorProps {
  /** A saved month to look at or correct. */
  opened?: SavedMonth
  /** Months that can be chosen when saving. */
  months: string[]
}

export default function MonthlyCalculator({
  opened,
  months,
}: MonthlyCalculatorProps) {
  const [sheet, setSheet] = useState(opened?.sheet ?? emptySheet)
  const [note, setNote] = useState(opened?.note ?? null)
  const [result, setResult] = useState<CalculatedBalance | null>(() =>
    opened ? calculateBalance(opened.sheet) : null
  )

  const handleImport = (imported: ExpenseSheet, importedNote: string) => {
    setSheet(imported)
    setNote(importedNote)
    setResult(null)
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
    setResult(null)
  }

  const handleCalculate = () => {
    setResult(calculateBalance(sheet))

    // Scroll to results
    setTimeout(() => {
      document
        .getElementById('results-container')
        ?.scrollIntoView({ behavior: 'smooth' })
    }, 100)
  }

  return (
    <>
      <KeepImporter onImport={handleImport} />
      <ExpenseForm
        sheet={sheet}
        onChange={handleChange}
        onCalculate={handleCalculate}
      />
      {result && (
        <div id="results-container">
          <Results balance={result.balance} issues={result.issues} />
          <SaveMonth
            sheet={sheet}
            note={note}
            months={months}
            openedMonth={opened?.month}
          />
        </div>
      )}
    </>
  )
}
