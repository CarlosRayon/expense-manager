'use client'

import { Repeat, X } from 'lucide-react'
import { type FormEvent, useEffect, useRef, useState } from 'react'
import { parseAmount } from '@/modules/expenses/domain/AmountExpression'
import { CATEGORIES, type CategoryId } from '@/modules/expenses/domain/Category'
import type { Expense } from '@/modules/expenses/domain/Expense'
import { Month } from '@/modules/expenses/domain/Month'
import { PAYERS, type PayerId } from '@/modules/expenses/domain/Payer'
import { tagOf } from '@/modules/expenses/domain/Tag'
import Option from '@/ui/Option'
import { CATEGORY_ICONS } from '@/ui/categoryIcons'
import { formatMonthName } from '@/ui/format'
import { useLedger } from '@/ui/ledger/LedgerProvider'
import { PAYER_FILL } from '@/ui/SplitBar'
import TagField, { type TagChoice } from './TagField'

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
  category: startCategory,
  month,
  today,
  onSaved,
  onClose,
}: ExpenseDialogProps) {
  const { tags, save, remove, createTag } = useLedger()
  const dialog = useRef<HTMLDialogElement>(null)
  const amountInput = useRef<HTMLInputElement>(null)
  const [error, setError] = useState('')
  const [isChoosingRemoval, setIsChoosingRemoval] = useState(false)
  const [category, setCategory] = useState(expense?.category ?? startCategory)
  const [tag, setTag] = useState<TagChoice>(
    expense?.tagId ? { id: expense.tagId } : null
  )
  // Fixed, so that pressing the button twice does not add it twice.
  const [id] = useState(() => expense?.id ?? crypto.randomUUID())

  const currentMonth = Month.of(today)
  // The months after it already have their own copy, with their own switch.
  const isOldCopy =
    expense?.isRecurring === true && expense.month.isBefore(currentMonth)

  useEffect(() => {
    dialog.current?.showModal()
    amountInput.current?.focus()
  }, [])

  const close = () => dialog.current?.close()

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!category) return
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
    const payer = text('payer') as PayerId
    const [, monthText, dayText] = text('date').match(/^(.{7})-(.{2})$/) ?? []
    const chosenMonth = Month.parse(monthText ?? '') ?? expense?.month ?? month

    try {
      const newTag =
        tag && 'newName' in tag && (await createTag(category, tag.newName))
      const tagId = tag && 'id' in tag ? tag.id : newTag ? newTag.id : null
      // Kept by a version without tags: the server knows if it had one.
      const isUnknown = expense !== null && expense.tagId === undefined
      await save([
        {
          id,
          month: chosenMonth,
          day: dayText ? Number(dayText) : null,
          payer,
          category,
          amount: isRefund !== isNegative ? amount.negate() : amount,
          comment: text('comment').trim() || null,
          isRecurring: isOldCopy || form.has('recurring'),
          tagId: tagId ?? (isUnknown ? undefined : null),
          createdAt: expense?.createdAt ?? new Date(),
        },
      ])
    } catch (error) {
      console.error('Could not keep the expense', error)
      setError('No se ha podido guardar en este dispositivo.')
      return
    }
    if (payer !== 'comun') localStorage.setItem(LAST_PERSON_KEY, payer)
    onSaved(chosenMonth)
    close()
  }

  const handleRemove = (expense: Expense) => {
    if (expense.isRecurring && !isOldCopy) setIsChoosingRemoval(true)
    else if (confirm('¿Borrar este gasto?')) void removeNow(expense)
  }

  const removeNow = async (expense: Expense) => {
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
                  required
                  checked={id === category}
                  onChange={() => {
                    setCategory(id)
                    // Each category has its own.
                    setTag(null)
                  }}
                  className="min-h-12 flex-col py-2 text-sm"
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
            {PAYERS.map(({ id, name }) => (
              <Option
                key={id}
                name="payer"
                value={id}
                required
                defaultChecked={
                  id ===
                  (expense?.payer ?? localStorage.getItem(LAST_PERSON_KEY))
                }
                className={`min-h-12 ${id === 'comun' ? 'col-span-2' : ''}`}
              >
                <span
                  aria-hidden
                  className={`size-3 rounded-full ${PAYER_FILL[id]}`}
                />
                {name}
                {id === 'comun' && (
                  <span className="text-sm font-normal">(no se reparte)</span>
                )}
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
              max={writeDate(currentMonth, currentMonth.lastDay)}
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

        {category && (
          <TagField
            category={category}
            current={expense ? tagOf(expense, tags) : undefined}
            choice={tag}
            onChange={setTag}
          />
        )}

        <label className="flex min-h-11 items-center gap-3">
          <input
            type="checkbox"
            name="refund"
            defaultChecked={(expense?.amount.cents ?? 0) < 0}
            className="accent-action size-5"
          />
          Es una devolución (resta)
        </label>

        {isOldCopy ? (
          <p className="bg-field flex gap-3 rounded-xl p-3 text-sm">
            <Repeat aria-hidden className="mt-0.5 size-4 shrink-0" />
            Es un gasto fijo. Lo que cambies aquí solo afecta a{' '}
            {nameMonth(expense.month)}. Para los meses siguientes, cambia el de{' '}
            {nameMonth(currentMonth)}.
          </p>
        ) : (
          <label className="flex min-h-11 items-start gap-3">
            <input
              type="checkbox"
              name="recurring"
              defaultChecked={expense?.isRecurring}
              aria-describedby="recurring-help"
              className="accent-action mt-0.5 size-5 shrink-0"
            />
            <span>
              Fijo cada mes
              <span id="recurring-help" className="text-muted block text-sm">
                {(expense?.month ?? month).isBefore(currentMonth)
                  ? 'Se apuntará solo en todos los meses siguientes, también en los que ya han empezado.'
                  : 'Se apuntará solo en los meses siguientes, con el importe que tenga aquí, hasta que lo quites.'}
              </span>
            </span>
          </label>
        )}

        {expense && isChoosingRemoval ? (
          <fieldset className="border-line space-y-2 rounded-xl border p-4">
            <legend className="px-1 font-medium">
              Es un gasto fijo. ¿Qué quieres borrar?
            </legend>
            <button
              type="button"
              onClick={() => removeNow(expense)}
              className="button-secondary text-bad w-full"
            >
              Solo el de {nameMonth(expense.month)}
            </button>
            <button
              type="button"
              onClick={() => removeNow({ ...expense, isRecurring: false })}
              className="button-secondary text-bad w-full"
            >
              Este y los de los meses siguientes
            </button>
            <button
              type="button"
              autoFocus
              onClick={() => setIsChoosingRemoval(false)}
              className="button-secondary w-full"
            >
              No borrar
            </button>
          </fieldset>
        ) : (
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
            <button className="button-primary min-h-12 flex-1">
              Guardar gasto
            </button>
          </div>
        )}
      </form>
    </dialog>
  )
}

/** Without sign: refunds have their own checkbox. */
const writeAmount = ({ amount }: Expense) =>
  Math.abs(amount.toEuros()).toFixed(2).replace('.', ',')

const nameMonth = (month: Month) =>
  formatMonthName(month.toString()).toLowerCase()

const writeDate = (month: Month, day: number) =>
  `${month}-${String(day).padStart(2, '0')}`

function defaultDate(expense: Expense | null, month: Month, today: Date) {
  if (expense) return expense.day ? writeDate(expense.month, expense.day) : ''
  if (month.toString() === Month.of(today).toString()) {
    return writeDate(month, today.getDate())
  }
  return writeDate(month, month.lastDay)
}
