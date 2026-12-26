'use client'

import { ChevronDown, ClipboardPaste } from 'lucide-react'
import { useState } from 'react'
import {
  type ImportedNote,
  importKeepNote,
} from '@/modules/expenses/application/importKeepNote'
import type { Expense } from '@/modules/expenses/domain/Expense'
import type { MonthlyAccount } from '@/modules/expenses/domain/MonthlyAccount'
import { formatMonth } from '@/ui/format'
import { useLedger } from '@/ui/ledger/LedgerProvider'
import IssueList from './IssueList'

const EXAMPLE = `Compra:
- Inés: 97,27€ + 1,95€
- Carlos: 28,77€ + 22,64€

Gasolina:
- Inés:
- Carlos: 38€`

type Result = Omit<ImportedNote, 'added'> & { added: Expense[] }

export default function KeepImporter({ account }: { account: MonthlyAccount }) {
  const { save, remove } = useLedger()
  const [text, setText] = useState('')
  const [result, setResult] = useState<Result | null>(null)
  const [hasFailed, setHasFailed] = useState(false)
  const month = formatMonth(account.month.toString())

  const run = async (work: () => Promise<Result | null>) => {
    setHasFailed(false)
    try {
      setResult(await work())
    } catch (error) {
      console.error('Could not import the note', error)
      setHasFailed(true)
    }
  }

  const handleImport = () =>
    run(async () => {
      const note = importKeepNote(text, account.expenses)
      const now = Date.now()
      const added = note.added.map((draft, index) => ({
        ...draft,
        id: crypto.randomUUID(),
        month: account.month,
        day: null,
        // Keeps the order of the note.
        createdAt: new Date(now + index),
      }))
      await save(added)
      return { ...note, added }
    })

  const handleUndo = (added: Expense[]) =>
    run(async () => {
      await remove(added)
      return null
    })

  return (
    <details className="card group">
      <summary className="flex min-h-16 list-none items-center gap-3 rounded-2xl px-4 font-semibold md:px-6 [&::-webkit-details-marker]:hidden">
        <ClipboardPaste aria-hidden className="size-5" />
        Traer gastos de una nota de Keep
        <ChevronDown
          aria-hidden
          className="text-muted ml-auto size-5 transition-transform group-open:rotate-180"
        />
      </summary>
      <div className="space-y-4 px-4 pb-6 md:px-6">
        <textarea
          id="keep-input"
          aria-label="Nota de Keep"
          aria-describedby="keep-help"
          placeholder={EXAMPLE}
          value={text}
          onChange={(event) => setText(event.target.value)}
          className="border-line bg-field placeholder:text-muted h-52 w-full rounded-xl border p-4 text-base"
        />
        <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
          <button
            onClick={handleImport}
            disabled={!text.trim()}
            className="button-primary"
          >
            Añadir a {month}
          </button>
          <p id="keep-help" className="text-muted text-sm">
            Solo añade los que falten. No borra ni cambia nada.
          </p>
        </div>
        <div role="status" className="space-y-3 empty:hidden">
          {result && (
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
              <p>{summarize(result)}</p>
              {result.added.length > 0 && (
                <button
                  onClick={() => handleUndo(result.added)}
                  className="button-secondary"
                >
                  Deshacer
                </button>
              )}
            </div>
          )}
          {result && result.issues.length > 0 && (
            <IssueList issues={result.issues} />
          )}
          {hasFailed && (
            <p className="text-bad">
              No se ha podido guardar en este dispositivo.
            </p>
          )}
        </div>
      </div>
    </details>
  )
}

function summarize({ added, repeated }: Result): string {
  const count = (expenses: unknown[]) =>
    expenses.length === 1 ? '1 gasto' : `${expenses.length} gastos`
  const already =
    repeated.length > 0 ? ` ${count(repeated)} ya estaban en el mes.` : ''
  return `Añadidos ${count(added)}.${already}`
}
