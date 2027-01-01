'use client'

import { LockKeyhole } from 'lucide-react'
import { type FormEvent, useEffect, useRef, useState } from 'react'
import { parseAmount } from '@/modules/expenses/domain/AmountExpression'
import { CalendarDate } from '@/modules/expenses/domain/CalendarDate'
import { Month } from '@/modules/expenses/domain/Month'
import {
  MAX_DESCRIPTION_LENGTH,
  type PrivateExpense,
  tagNames,
} from '@/modules/notebook/domain/PrivateExpense'
import AmountField from '@/ui/AmountField'
import Dialog from '@/ui/Dialog'
import { useLedger } from '@/ui/ledger/LedgerProvider'
import TagPicker, { type TagChoice } from '@/ui/TagPicker'

interface PrivateExpenseDialogProps {
  /** Null to add a new one. */
  expense: PrivateExpense | null
  /** All of them, to offer their tags. */
  expenses: PrivateExpense[]
  /** The one on screen, where new expenses are expected to go. */
  month: Month
  today: Date
  onSaved: (month: Month) => void
  onClose: () => void
}

const WRONG_AMOUNT = 'Escribe un solo importe, por ejemplo 28,77.'
const PROBLEMS = {
  'wrong-description': 'Escribe en qué ha sido.',
  'wrong-date': 'Revisa el día.',
  'wrong-tag': 'Revisa el nombre de la etiqueta.',
  'not-saved': 'No se ha podido guardar en este dispositivo.',
}
const INPUT =
  'border-line bg-field placeholder:text-muted h-12 w-full min-w-0 appearance-none rounded-xl border px-3 text-base'

export default function PrivateExpenseDialog({
  expense,
  expenses,
  month,
  today,
  onSaved,
  onClose,
}: PrivateExpenseDialogProps) {
  const { savePrivate, removePrivate } = useLedger()
  const dialog = useRef<HTMLDialogElement>(null)
  const amountInput = useRef<HTMLInputElement>(null)
  const [amountError, setAmountError] = useState('')
  const [problem, setProblem] = useState<keyof typeof PROBLEMS | null>(null)
  const [tag, setTag] = useState<TagChoice>(
    expense?.tag ? { id: expense.tag } : null
  )
  // Fixed, so that pressing the button twice does not add it twice.
  const [id] = useState(() => expense?.id ?? crypto.randomUUID())
  const currentMonth = Month.of(today)

  // Once the dialog is open: autoFocus would be too early.
  useEffect(() => amountInput.current?.focus(), [])

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const text = (name: string) => String(form.get(name) ?? '')

    const amount = parseAmount(text('amount'))
    if (!amount) {
      setAmountError(WRONG_AMOUNT)
      amountInput.current?.focus()
      return
    }
    const date = CalendarDate.parse(text('date'))
    if (!date) return setProblem('wrong-date')

    const tagName = tag && ('id' in tag ? tag.id : tag.newName.trim())
    try {
      const result = await savePrivate({
        id,
        date,
        amount,
        description: text('description'),
        tag: tagName || null,
        createdAt: expense?.createdAt ?? new Date(),
        isDeleted: false,
      })
      if (result === 'wrong-amount') return setAmountError(WRONG_AMOUNT)
      if (result !== 'done') return setProblem(result)
      onSaved(date.month)
      dialog.current?.close()
    } catch (error) {
      console.error('Could not keep the private expense', error)
      setProblem('not-saved')
    }
  }

  const handleRemove = async (expense: PrivateExpense) => {
    if (!confirm(`¿Borrar «${expense.description}»?`)) return
    try {
      await removePrivate(expense)
      dialog.current?.close()
    } catch (error) {
      console.error('Could not delete the private expense', error)
      setProblem('not-saved')
    }
  }

  return (
    <Dialog
      ref={dialog}
      title={expense ? 'Cambiar gasto privado' : 'Nuevo gasto privado'}
      isFullScreenOnPhones
      onClose={onClose}
    >
      <form
        onSubmit={handleSubmit}
        onChange={() => setProblem(null)}
        className="mt-5 space-y-5"
      >
        <AmountField
          ref={amountInput}
          defaultCents={expense?.amount.cents ?? null}
          error={amountError}
          onChange={() => setAmountError('')}
        />
        <div>
          <label htmlFor="description" className="mb-1.5 block font-medium">
            En qué
          </label>
          <input
            id="description"
            name="description"
            required
            maxLength={MAX_DESCRIPTION_LENGTH}
            autoComplete="off"
            placeholder="Por ejemplo, un libro"
            defaultValue={expense?.description}
            className={INPUT}
          />
        </div>
        <div>
          <label htmlFor="date" className="mb-1.5 block font-medium">
            Día
          </label>
          <input
            id="date"
            name="date"
            type="date"
            required
            min="2000-01-01"
            max={lastDayOf(currentMonth)}
            defaultValue={
              expense?.date.toString() ??
              (month.toString() === currentMonth.toString()
                ? CalendarDate.of(today).toString()
                : lastDayOf(month))
            }
            className={INPUT}
          />
        </div>
        <TagPicker
          label="Etiqueta"
          offered={tagNames(expenses).map((name) => ({ id: name, name }))}
          choice={tag}
          onChange={setTag}
        />
        <p className="text-muted flex gap-2 text-sm">
          <LockKeyhole aria-hidden className="mt-0.5 size-4 shrink-0" />
          Solo lo verás tú.
        </p>
        <p role="alert" className="text-bad text-sm empty:hidden">
          {problem && PROBLEMS[problem]}
        </p>
        <div className="flex gap-3">
          {expense && (
            <button
              type="button"
              onClick={() => handleRemove(expense)}
              className="button-secondary text-bad"
            >
              Borrar
            </button>
          )}
          <button className="button-primary min-h-12 flex-1">Guardar</button>
        </div>
      </form>
    </Dialog>
  )
}

const lastDayOf = (month: Month) => `${month}-${month.lastDay}`
