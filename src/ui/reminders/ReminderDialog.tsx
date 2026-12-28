'use client'

import {
  type ComponentProps,
  type FormEvent,
  useEffect,
  useRef,
  useState,
} from 'react'
import { CalendarDate } from '@/modules/expenses/domain/CalendarDate'
import {
  MAX_REMINDER_COMMENT_LENGTH,
  type Reminder,
} from '@/modules/expenses/domain/Reminder'
import CategoryField from '@/ui/CategoryField'
import Dialog from '@/ui/Dialog'
import { useLedger } from '@/ui/ledger/LedgerProvider'
import Option from '@/ui/Option'

interface ReminderDialogProps {
  /** With the dates on screen. Null to add a new one. */
  current: Reminder | null
  onClose: () => void
}

const PROBLEMS = {
  'wrong-comment': 'Escribe qué hay que pagar.',
  'ends-before-it-starts': 'El último día es anterior al primero.',
  'wrong-date': 'Revisa las fechas.',
  'not-saved': 'No se ha podido guardar en este dispositivo.',
}

export default function ReminderDialog({
  current,
  onClose,
}: ReminderDialogProps) {
  const { saveReminder, removeReminder } = useLedger()
  const dialog = useRef<HTMLDialogElement>(null)
  const commentInput = useRef<HTMLInputElement>(null)
  const [problem, setProblem] = useState<keyof typeof PROBLEMS | null>(null)
  const [category, setCategory] = useState(current?.category ?? null)
  const [isPeriod, setIsPeriod] = useState(Boolean(current?.until))
  const [from, setFrom] = useState(current?.from.toString() ?? '')
  // Fixed, so that pressing the button twice does not add it twice.
  const [id] = useState(() => current?.id ?? crypto.randomUUID())

  // Only to add: to change the dates, the keyboard would be in the way.
  useEffect(() => {
    if (!current) commentInput.current?.focus()
  }, [current])

  /** Closes unless there is something to say. */
  const run = async (work: () => Promise<typeof problem>) => {
    try {
      const problem = await work()
      if (problem) setProblem(problem)
      else dialog.current?.close()
    } catch (error) {
      console.error('Could not change the reminder', error)
      setProblem('not-saved')
    }
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!category) return
    const form = new FormData(event.currentTarget)
    const text = (name: string) => String(form.get(name) ?? '')

    const firstDay = CalendarDate.parse(text('from'))
    const lastDay = isPeriod ? CalendarDate.parse(text('until')) : null
    void run(async () => {
      if (!firstDay || (isPeriod && !lastDay)) return 'wrong-date'
      const result = await saveReminder({
        id,
        category,
        comment: text('comment'),
        from: firstDay,
        until: lastDay,
        isYearly: form.has('yearly'),
        isDeleted: false,
      })
      return result === 'done' ? null : result
    })
  }

  const handleRemove = (reminder: Reminder) => {
    const { comment, isYearly } = reminder
    const forever = isYearly ? ' No volverá a salir ningún año.' : ''
    if (!confirm(`¿Borrar «${comment}»?${forever}`)) return
    void run(async () => {
      await removeReminder(reminder)
      return null
    })
  }

  return (
    <Dialog
      ref={dialog}
      title={current ? 'Cambiar recordatorio' : 'Nuevo recordatorio'}
      isFullScreenOnPhones
      onClose={onClose}
    >
      <form
        onSubmit={handleSubmit}
        onChange={() => setProblem(null)}
        className="mt-5 space-y-5"
      >
        <div>
          <label htmlFor="comment" className="mb-1.5 block font-medium">
            Comentario
          </label>
          <input
            ref={commentInput}
            id="comment"
            name="comment"
            required
            maxLength={MAX_REMINDER_COMMENT_LENGTH}
            autoComplete="off"
            placeholder="Qué hay que pagar, por ejemplo el IBI"
            defaultValue={current?.comment}
            className="border-line bg-field placeholder:text-muted h-12 w-full rounded-xl border px-3 text-base"
          />
        </div>

        <CategoryField value={category} onChange={setCategory} />

        <fieldset>
          <legend className="mb-1.5 font-medium">¿Cuándo?</legend>
          <div className="grid grid-cols-2 gap-2">
            <Option
              name="kind"
              checked={!isPeriod}
              onChange={() => setIsPeriod(false)}
            >
              Un día
            </Option>
            <Option
              name="kind"
              checked={isPeriod}
              onChange={() => setIsPeriod(true)}
            >
              Un periodo
            </Option>
          </div>
          <div className="mt-3 grid grid-cols-2 gap-3">
            <DateField
              name="from"
              label={isPeriod ? 'Desde' : 'Día'}
              value={from}
              onChange={(event) => setFrom(event.target.value)}
            />
            {isPeriod && (
              <DateField
                name="until"
                label="Hasta"
                min={from || undefined}
                defaultValue={current?.until?.toString()}
              />
            )}
          </div>
        </fieldset>

        <label className="flex min-h-11 items-start gap-3">
          <input
            type="checkbox"
            name="yearly"
            defaultChecked={current?.isYearly}
            aria-describedby="yearly-help"
            className="accent-action mt-0.5 size-5 shrink-0"
          />
          <span>
            Se repite cada año
            <span id="yearly-help" className="text-muted block text-sm">
              Cuando pase, saldrá solo el del año siguiente en las mismas
              fechas.
            </span>
          </span>
        </label>

        <p role="alert" className="text-bad text-sm empty:hidden">
          {problem && PROBLEMS[problem]}
        </p>
        <div className="flex gap-3">
          {current && (
            <button
              type="button"
              onClick={() => handleRemove(current)}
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

function DateField({
  name,
  label,
  ...input
}: ComponentProps<'input'> & { name: string; label: string }) {
  return (
    <div className="min-w-0">
      <label htmlFor={name} className="mb-1.5 block font-medium">
        {label}
      </label>
      <input
        id={name}
        name={name}
        type="date"
        required
        min="2000-01-01"
        max="2099-12-31"
        {...input}
        className="border-line bg-field h-12 w-full min-w-0 appearance-none rounded-xl border px-3 text-base"
      />
    </div>
  )
}
