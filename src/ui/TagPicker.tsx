import { Check, Plus } from 'lucide-react'
import type { ReactNode } from 'react'
import { MAX_TAG_LENGTH } from '@/modules/expenses/domain/Tag'
import Option from './Option'

/** A tag that exists, or the name of one to create with the expense. */
export type TagChoice = { id: string } | { newName: string } | null

interface TagPickerProps {
  label: ReactNode
  offered: readonly { id: string; name: string }[]
  choice: TagChoice
  onChange: (choice: TagChoice) => void
}

/** One tag at most, which can also be written there. */
export default function TagPicker({
  label,
  offered,
  choice,
  onChange,
}: TagPickerProps) {
  const chosenId = choice && 'id' in choice ? choice.id : null
  const newName = choice && 'newName' in choice ? choice.newName : null

  return (
    <fieldset>
      <legend className="mb-1.5 font-medium">
        {label}{' '}
        <span className="text-muted text-sm font-normal">(opcional)</span>
      </legend>
      <div className="flex flex-wrap gap-2">
        {offered.map(({ id, name }) => (
          // One at most, but pressing it again takes it off.
          <Option
            key={id}
            type="checkbox"
            checked={id === chosenId}
            onChange={() => onChange(id === chosenId ? null : { id })}
            className="max-w-full px-3.5"
          >
            {id === chosenId && (
              <Check aria-hidden className="size-4 shrink-0" />
            )}
            <span className="truncate">{name}</span>
          </Option>
        ))}
        {newName === null ? (
          <button
            type="button"
            onClick={() => onChange({ newName: '' })}
            className="border-line text-muted hover:border-muted hover:text-ink flex min-h-11 items-center gap-1.5 rounded-xl border border-dashed px-3.5 font-medium"
          >
            <Plus aria-hidden className="size-4" />
            Nueva
          </button>
        ) : (
          <input
            autoFocus
            aria-label="Nombre de la nueva etiqueta"
            placeholder="Nombre de la nueva etiqueta"
            autoComplete="off"
            maxLength={MAX_TAG_LENGTH}
            value={newName}
            onChange={(event) => onChange({ newName: event.target.value })}
            className="border-line bg-field placeholder:text-muted h-11 w-full rounded-xl border px-3 text-base"
          />
        )}
      </div>
    </fieldset>
  )
}
