'use client'

import { useState } from 'react'
import {
  calculateBalance,
  type CalculatedBalance,
} from '@/modules/expenses/application/calculateBalance'
import type { CategoryId } from '@/modules/expenses/domain/Category'
import {
  emptySheet,
  type ExpenseSheet,
} from '@/modules/expenses/domain/ExpenseSheet'
import type { PersonId } from '@/modules/expenses/domain/Person'
import ExpenseForm from '@/ui/ExpenseForm'
import KeepImporter from '@/ui/KeepImporter'
import Results from '@/ui/Results'

export default function MonthlyCalculator() {
  const [sheet, setSheet] = useState(emptySheet)
  const [result, setResult] = useState<CalculatedBalance | null>(null)

  const handleImport = (imported: ExpenseSheet) => {
    setSheet(imported)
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
        </div>
      )}
    </>
  )
}
