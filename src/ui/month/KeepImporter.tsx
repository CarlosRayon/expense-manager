'use client'

import { ChevronDown, ClipboardPaste } from 'lucide-react'
import { useState } from 'react'
import {
  type ImportIssue,
  importKeepNote,
} from '@/modules/expenses/application/importKeepNote'
import type { ExpenseSheet } from '@/modules/expenses/domain/ExpenseSheet'
import IssueList from './IssueList'

interface KeepImporterProps {
  startsOpen: boolean
  onImport: (sheet: ExpenseSheet, note: string) => void
}

const EXAMPLE = `Compra:
- Inés: 97,27€ + 1,95€
- Carlos: 28,77€ + 22,64€

Gasolina:
- Inés:
- Carlos: 38€`

export default function KeepImporter({
  startsOpen,
  onImport,
}: KeepImporterProps) {
  const [isOpen, setIsOpen] = useState(startsOpen)
  const [text, setText] = useState('')
  const [issues, setIssues] = useState<ImportIssue[]>([])

  const handleImport = () => {
    const imported = importKeepNote(text)
    // Doubtful amounts are shown next to their field. The rest have no field.
    const unplaced = imported.issues.filter((issue) => !('person' in issue))
    onImport(imported.sheet, text)
    setIssues(unplaced)
    // Keep the note at hand when there is something to correct in it.
    if (unplaced.length === 0) {
      setText('')
      setIsOpen(false)
    }
  }

  return (
    <details
      open={isOpen}
      onToggle={(event) => setIsOpen(event.currentTarget.open)}
      className="card group"
    >
      <summary className="flex min-h-16 list-none items-center gap-3 rounded-2xl px-6 font-semibold [&::-webkit-details-marker]:hidden">
        <ClipboardPaste aria-hidden className="size-5" />
        Pegar la nota de Keep
        <ChevronDown
          aria-hidden
          className="text-muted ml-auto size-5 transition-transform group-open:rotate-180"
        />
      </summary>
      <div className="space-y-4 px-6 pb-6">
        <textarea
          id="keep-input"
          aria-label="Nota de Keep"
          aria-describedby="keep-help"
          placeholder={EXAMPLE}
          value={text}
          onChange={(event) => setText(event.target.value)}
          className="border-line bg-field placeholder:text-muted h-52 w-full rounded-xl border p-4 text-base"
        />
        {issues.length > 0 && (
          <div role="alert">
            <p className="mb-2 font-semibold">Hay líneas sin sumar</p>
            <IssueList issues={issues} />
          </div>
        )}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
          <button
            onClick={handleImport}
            disabled={!text.trim()}
            className="button-primary"
          >
            Rellenar gastos
          </button>
          <p id="keep-help" className="text-muted text-sm">
            Sustituye todos los gastos que haya en pantalla.
          </p>
        </div>
      </div>
    </details>
  )
}
