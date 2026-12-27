'use client'

import { Plus } from 'lucide-react'
import { useSearchParams } from 'next/navigation'
import { useState } from 'react'
import type { CategoryId } from '@/modules/expenses/domain/Category'
import type { Expense } from '@/modules/expenses/domain/Expense'
import { Month } from '@/modules/expenses/domain/Month'
import {
  accountOf,
  accountsByMonth,
} from '@/modules/expenses/domain/accountsByMonth'
import { useLedger } from '@/ui/ledger/LedgerProvider'
import LoadingExpenses from '@/ui/ledger/LoadingExpenses'
import CategoryList from './CategoryList'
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
  const [isExporting, setIsExporting] = useState(false)

  if (!ledger || isLoading) return <LoadingExpenses />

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
          onExport={() => setIsExporting(true)}
        />
        <KeepImporter key={`note-${month}`} account={account} />
      </div>
      <button
        onClick={() => setEditing({ category: null })}
        className="button-primary fixed right-4 bottom-[calc(5rem+env(safe-area-inset-bottom))] z-10 min-h-14 rounded-2xl shadow-lg md:right-8 md:bottom-4"
      >
        <Plus aria-hidden className="size-5" />
        Añadir gasto
      </button>
      {editing && (
        <ExpenseDialog
          expense={'expense' in editing ? editing.expense : null}
          category={'category' in editing ? editing.category : null}
          month={month}
          today={today}
          onSaved={select}
          onClose={() => setEditing(null)}
        />
      )}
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
