'use client'

import { useSearchParams } from 'next/navigation'
import { useState } from 'react'
import type { CategoryId } from '@/modules/expenses/domain/Category'
import type { Expense } from '@/modules/expenses/domain/Expense'
import { Month } from '@/modules/expenses/domain/Month'
import {
  accountOf,
  accountsByMonth,
} from '@/modules/expenses/domain/accountsByMonth'
import AddButton from '@/ui/AddButton'
import { arrangeCategories } from '@/ui/categoryLayout'
import { useLedger } from '@/ui/ledger/LedgerProvider'
import Loading from '@/ui/ledger/Loading'
import CategoryList from './CategoryList'
import CategorySorter from './CategorySorter'
import ExpenseDialog from './ExpenseDialog'
import ExportDialog from './ExportDialog'
import KeepImporter from './KeepImporter'
import MonthPicker from './MonthPicker'
import MonthSummary from './MonthSummary'
import { monthHref } from './monthHref'
import PendingMonths from './PendingMonths'

type Editing = { expense: Expense } | { category: CategoryId | null }

export default function MonthView() {
  const { ledger, expenses, tags, isLoading } = useLedger()
  // In the address, so that other sections can lead to a month. Without it the
  // calendar is followed, also when the app stays open for days.
  const selected = Month.parse(useSearchParams().get('mes') ?? '')
  const [editing, setEditing] = useState<Editing | null>(null)
  const [isSorting, setIsSorting] = useState(false)
  const [isExporting, setIsExporting] = useState(false)

  if (!ledger || isLoading) return <Loading />

  const today = new Date()
  const currentMonth = Month.of(today)
  const month = selected ?? currentMonth
  const select = (month: Month) =>
    window.history.replaceState(null, '', monthHref(month, currentMonth))

  const account = accountOf(month, expenses, ledger.payments)
  const accounts = accountsByMonth(expenses, ledger.payments)

  return (
    <>
      <MonthPicker
        month={month.toString()}
        currentMonth={currentMonth.toString()}
        accounts={accounts}
        onSelect={select}
      />
      <div className="space-y-6">
        {!selected && (
          <PendingMonths
            accounts={accounts}
            before={currentMonth}
            onSelect={select}
          />
        )}
        <MonthSummary key={month.toString()} account={account} />
        <CategoryList
          account={account}
          tags={tags}
          unsent={new Set(ledger.changes.map(({ expense }) => expense.id))}
          onAdd={(category) => setEditing({ category })}
          onEdit={(expense) => setEditing({ expense })}
          onSort={() => setIsSorting(true)}
          onExport={() => setIsExporting(true)}
        />
        <KeepImporter key={`note-${month}`} account={account} />
      </div>
      <AddButton onClick={() => setEditing({ category: null })}>
        Añadir gasto
      </AddButton>
      {editing && (
        <ExpenseDialog
          expense={'expense' in editing ? editing.expense : null}
          category={'category' in editing ? editing.category : null}
          month={month}
          today={today}
          onSaved={(month, category) => {
            select(month)
            // So that it can be seen where it went.
            arrangeCategories().expand([category])
          }}
          onClose={() => setEditing(null)}
        />
      )}
      {isSorting && <CategorySorter onClose={() => setIsSorting(false)} />}
      {isExporting && (
        <ExportDialog
          account={account}
          tags={tags}
          onClose={() => setIsExporting(false)}
        />
      )}
    </>
  )
}
