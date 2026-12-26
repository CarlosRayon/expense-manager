import type { SheetIssue } from '@/modules/expenses/application/calculateBalance'
import type { Person } from '@/modules/expenses/domain/Person'
import { formatCents } from '@/ui/format'
import { EXPLANATIONS } from './issues'
import { PERSON_FILL } from './SplitBar'

interface AmountFieldProps {
  id: string
  person: Person
  categoryLabel: string
  text: string
  paidCents: number
  issues: SheetIssue[]
  onChange: (text: string) => void
}

const BOX =
  'col-start-1 row-start-1 w-full rounded-xl border px-3 py-2.5 text-base break-words whitespace-pre-wrap'

/** Grows with its content, so every amount is always in sight. */
export default function AmountField({
  id,
  person,
  categoryLabel,
  text,
  paidCents,
  issues,
  onChange,
}: AmountFieldProps) {
  return (
    <div className="min-w-0">
      <div className="mb-1.5 flex flex-wrap items-center gap-x-2 text-sm">
        <span
          aria-hidden
          className={`size-2.5 rounded-full ${PERSON_FILL[person.id]}`}
        />
        <label htmlFor={id}>
          <span className="sr-only">{categoryLabel}, </span>
          {person.name}
        </label>
        {paidCents !== 0 && (
          <span className="ml-auto font-medium tabular-nums">
            {formatCents(paidCents)}
          </span>
        )}
      </div>
      <div className="grid">
        {/* Same text and box as the field: it gives the row its height. */}
        <div aria-hidden className={`${BOX} invisible`}>
          {text + ' '}
        </div>
        <textarea
          id={id}
          rows={1}
          value={text}
          placeholder="Sin gastos"
          aria-invalid={issues.length > 0}
          aria-describedby={issues.length > 0 ? `${id}-issues` : undefined}
          onChange={(event) =>
            onChange(event.target.value.replace(/\s*\n\s*/g, ' '))
          }
          className={`${BOX} bg-field placeholder:text-muted resize-none overflow-hidden ${issues.length > 0 ? 'border-warn' : 'border-line'}`}
        />
      </div>
      {issues.length > 0 && (
        <ul id={`${id}-issues`} className="text-warn mt-1.5 text-sm">
          {issues.map((issue, index) => (
            <li key={index}>
              <strong className="break-words">{issue.text}</strong>.{' '}
              {EXPLANATIONS[issue.kind]}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
