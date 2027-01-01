'use client'

import { type FormEvent, useRef, useState } from 'react'
import { MAX_TAG_LENGTH } from '@/modules/expenses/domain/Tag'
import {
  isSameTagName,
  type PrivateExpense,
  tagNames,
} from '@/modules/notebook/domain/PrivateExpense'
import Dialog from '@/ui/Dialog'
import { countExpenses } from '@/ui/format'
import { useLedger } from '@/ui/ledger/LedgerProvider'

interface PrivateTagDialogProps {
  tag: string
  /** Of every month. */
  expenses: PrivateExpense[]
  onClose: () => void
}

export default function PrivateTagDialog({
  tag,
  expenses,
  onClose,
}: PrivateTagDialogProps) {
  const { renamePrivateTag, removePrivateTag } = useLedger()
  const dialog = useRef<HTMLDialogElement>(null)
  const [error, setError] = useState('')
  const uses = expenses.filter((expense) => isSameTagName(expense.tag, tag))

  /** Closes unless there is something to say. */
  const run = async (work: () => Promise<'done' | 'wrong-tag' | void>) => {
    try {
      if ((await work()) === 'wrong-tag') setError('Escribe un nombre.')
      else dialog.current?.close()
    } catch (error) {
      console.error('Could not change the private tag', error)
      setError('No se ha podido guardar en este dispositivo.')
    }
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const name = String(new FormData(event.currentTarget).get('name') ?? '')
    const other = tagNames(expenses).find(
      (known) => isSameTagName(known, name) && !isSameTagName(known, tag)
    )
    const question = `Ya tienes la etiqueta «${other}». ¿Juntar las dos? Después no se pueden separar.`
    if (other && !confirm(question)) return
    void run(() => renamePrivateTag(tag, name))
  }

  const handleRemove = () => {
    const question = `¿Quitar «${tag}»? Los gastos que la tienen no se borran: se quedan sin etiqueta.`
    if (confirm(question)) void run(() => removePrivateTag(tag))
  }

  return (
    <Dialog ref={dialog} title="Cambiar etiqueta" onClose={onClose}>
      <form onSubmit={handleSubmit} className="mt-4 space-y-5">
        <div>
          <label htmlFor="tag-name" className="mb-1.5 block font-medium">
            Nombre
          </label>
          <input
            id="tag-name"
            name="name"
            autoComplete="off"
            maxLength={MAX_TAG_LENGTH}
            defaultValue={tag}
            onChange={() => setError('')}
            aria-invalid={error !== ''}
            aria-describedby="tag-error tag-help"
            className="border-line bg-field h-12 w-full rounded-xl border px-3 text-base"
          />
          <p
            id="tag-error"
            role="alert"
            className="text-bad mt-1.5 text-sm empty:hidden"
          >
            {error}
          </p>
          <p id="tag-help" className="text-muted mt-1.5 text-sm">
            {uses.length === 1 ? 'La tiene' : 'La tienen'}{' '}
            {countExpenses(uses.length)}, contando todos los meses.
          </p>
        </div>
        <div className="flex gap-3">
          <button
            type="button"
            onClick={handleRemove}
            className="button-secondary text-bad"
          >
            Quitar
          </button>
          <button className="button-primary min-h-12 flex-1">Guardar</button>
        </div>
      </form>
    </Dialog>
  )
}
