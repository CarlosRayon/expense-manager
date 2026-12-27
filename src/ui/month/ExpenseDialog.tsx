'use client'

import { X } from 'lucide-react'
import { type FormEvent, useEffect, useRef, useState } from 'react'
import { parseAmount } from '@/modules/expenses/domain/AmountExpression'
import { CATEGORIES, type CategoryId } from '@/modules/expenses/domain/Category'
import type { Expense } from '@/modules/expenses/domain/Expense'
import { Month } from '@/modules/expenses/domain/Month'
import { PEOPLE, type PersonId } from '@/modules/expenses/domain/Person'
import { useLedger } from '@/ui/ledger/LedgerProvider'
import { CATEGORY_ICONS } from './categoryIcons'
import { PERSON_FILL } from './SplitBar'

interface ExpenseDialogProps {
  /** Null to add a new one. */
  expense: Expense | null
  category: CategoryId | null
  /** The one on screen, where new expenses are expected to go. */
  month: Month
  today: Date
  onSaved: (month: Month) => void
  onClose: () => void
}

/** Whoever used this device last is most likely using it again. */
const LAST_PERSON_KEY = 'last-person'

export default function ExpenseDialog({
  expense,
  category,
  month,
  today,
  onSaved,
  onClose,
}: ExpenseDialogProps) {
  const { save, remove } = useLedger()
  const dialog = useRef<HTMLDialogElement>(null)
  const amountInput = useRef<HTMLInputElement>(null)
  const [error, setError] = useState('')
  // Fixed, so that pressing the button twice does not add it twice.
  const [id] = useState(() => expense?.id ?? crypto.randomUUID())

  useEffect(() => {
    dialog.current?.showModal()
    amountInput.current?.focus()
  }, [])

  const close = () => dialog.current?.close()

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const text = (name: string) => String(form.get(name) ?? '')

    const amount = parseAmount(text('amount'))
    if (!amount) {
      setError('Escribe un solo importe, por ejemplo 28,77.')
      amountInput.current?.focus()
      return
    }
    const isRefund = form.has('refund') || amount.cents < 0
    const isNegative = amount.cents < 0
    const person = text('person') as PersonId
    const [, monthText, dayText] = text('date').match(/^(.{7})-(.{2})$/) ?? []
    const chosenMonth = Month.parse(monthText ?? '') ?? expense?.month ?? month

    try {
      await save([
        {
          id,
          month: chosenMonth,
          day: dayText ? Number(dayText) : null,
          person,
          category: text('category') as CategoryId,
          amount: isRefund !== isNegative ? amount.negate() : amount,
          comment: text('comment').trim() || null,
          createdAt: expense?.createdAt ?? new Date(),
        },
      ])
    } catch (error) {
      console.error('Could not keep the expense', error)
      setError('No se ha podido guardar en este dispositivo.')
      return
    }
    localStorage.setItem(LAST_PERSON_KEY, person)
    onSaved(chosenMonth)
    close()
  }

  const handleRemove = async () => {
    if (!expense || !confirm('¿Borrar este gasto?')) return
    try {
      await remove([expense])
      close()
    } catch (error) {
      console.error('Could not delete the expense', error)
      setError('No se ha podido borrar.')
    }
  }

  return (
    <dialog
      ref={dialog}
      onClose={onClose}
      aria-labelledby="expense-title"
      className="bg-surface text-ink sm:border-line m-0 h-dvh max-h-none w-full max-w-none overflow-y-auto pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] backdrop:bg-black/50 sm:m-auto sm:h-fit sm:max-h-[calc(100dvh-2rem)] sm:max-w-lg sm:rounded-2xl sm:border"
    >
      <form onSubmit={handleSubmit} className="space-y-5 p-5 sm:p-6">
        <div className="flex items-center justify-between">
          <h2 id="expense-title" className="text-xl font-bold">
            {expense ? 'Cambiar gasto' : 'Nuevo gasto'}
          </h2>
          <button
            type="button"
            onClick={close}
            aria-label="Cerrar sin guardar"
            className="text-muted hover:bg-field hover:text-ink -mr-2 grid size-11 place-items-center rounded-xl"
          >
            <X aria-hidden className="size-5" />
          </button>
        </div>

        <div>
          <label htmlFor="amount" className="mb-1.5 block font-medium">
            Importe
          </label>
          <div className="relative">
            <input
              ref={amountInput}
              id="amount"
              name="amount"
              inputMode="decimal"
              autoComplete="off"
              placeholder="0,00"
              defaultValue={expense ? writeAmount(expense) : ''}
              onChange={() => setError('')}
              aria-invalid={error !== ''}
              aria-describedby="expense-error"
              className="border-line bg-field placeholder:text-muted h-16 w-full rounded-xl border pr-12 pl-4 text-3xl font-bold"
            />
            <span
              aria-hidden
              className="text-muted absolute inset-y-0 right-4 grid place-items-center text-2xl"
            >
              €
            </span>
          </div>
          <p
            id="expense-error"
            role="alert"
            className="text-bad mt-1.5 text-sm empty:hidden"
          >
            {error}
          </p>
        </div>

        <fieldset>
          <legend className="mb-1.5 font-medium">Concepto</legend>
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
            {CATEGORIES.map(({ id, label }) => {
              const Icon = CATEGORY_ICONS[id]
              return (
                <Option
                  key={id}
                  name="category"
                  value={id}
                  isDefault={id === (expense?.category ?? category)}
                  className="flex-col py-2 text-sm"
                >
                  <Icon aria-hidden className="size-5" />
                  {label}
                </Option>
              )
            })}
          </div>
        </fieldset>

        <fieldset>
          <legend className="mb-1.5 font-medium">¿Quién ha pagado?</legend>
          <div className="grid grid-cols-2 gap-2">
            {PEOPLE.map(({ id, name }) => (
              <Option
                key={id}
                name="person"
                value={id}
                isDefault={
                  id ===
                  (expense?.person ?? localStorage.getItem(LAST_PERSON_KEY))
                }
              >
                <span
                  aria-hidden
                  className={`size-3 rounded-full ${PERSON_FILL[id]}`}
                />
                {name}
              </Option>
            ))}
          </div>
        </fieldset>

        <div className="grid grid-cols-2 gap-3">
          <div className="min-w-0">
            <label htmlFor="date" className="mb-1.5 block font-medium">
              Día
            </label>
            <input
              id="date"
              name="date"
              type="date"
              // Expenses that come from a note have no day.
              required={!expense || expense.day !== null}
              min="2000-01-01"
              max={writeDate(Month.of(today), today.getDate())}
              defaultValue={defaultDate(expense, month, today)}
              className="border-line bg-field h-12 w-full min-w-0 appearance-none rounded-xl border px-3 text-base"
            />
          </div>
          <div className="min-w-0">
            <label htmlFor="comment" className="mb-1.5 block font-medium">
              Comentario
            </label>
            <input
              id="comment"
              name="comment"
              maxLength={200}
              autoComplete="off"
              placeholder="Opcional"
              defaultValue={expense?.comment ?? ''}
              className="border-line bg-field placeholder:text-muted h-12 w-full rounded-xl border px-3 text-base"
            />
          </div>
        </div>

        <label className="flex min-h-11 items-center gap-3">
          <input
            type="checkbox"
            name="refund"
            defaultChecked={(expense?.amount.cents ?? 0) < 0}
            className="accent-action size-5"
          />
          Es una devolución (resta)
        </label>

        <div className="flex gap-3">
          {expense && (
            <button
              type="button"
              onClick={handleRemove}
              className="button-secondary text-bad"
            >
              Borrar
            </button>
          )}
          <button className="button-primary min-h-12 flex-1">
            Guardar gasto
          </button>
        </div>
      </form>
    </dialog>
  )
}

function Option({
  name,
  value,
  isDefault,
  className = '',
  children,
}: {
  name: string
  value: string
  isDefault: boolean
  className?: string
  children: React.ReactNode
}) {
  return (
    <label
      className={`border-line bg-field hover:border-muted has-checked:border-action has-checked:bg-action has-checked:text-on-action has-focus-visible:outline-ink relative flex min-h-12 cursor-pointer items-center justify-center gap-1.5 rounded-xl border px-2 text-center font-medium has-focus-visible:outline-2 has-focus-visible:outline-offset-2 ${className}`}
    >
      <input
        type="radio"
        name={name}
        value={value}
        required
        defaultChecked={isDefault}
        className="absolute inset-0 cursor-pointer opacity-0"
      />
      {children}
    </label>
  )
}

/** Without sign: refunds have their own checkbox. */
const writeAmount = ({ amount }: Expense) =>
  Math.abs(amount.toEuros()).toFixed(2).replace('.', ',')

const writeDate = (month: Month, day: number) =>
  `${month}-${String(day).padStart(2, '0')}`

function defaultDate(expense: Expense | null, month: Month, today: Date) {
  if (expense) return expense.day ? writeDate(expense.month, expense.day) : ''
  if (month.toString() === Month.of(today).toString()) {
    return writeDate(month, today.getDate())
  }
  const lastDay = new Date(month.year, month.number, 0).getDate()
  return writeDate(month, lastDay)
}
