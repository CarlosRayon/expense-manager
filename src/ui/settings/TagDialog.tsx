'use client'

import { type FormEvent, useEffect, useRef, useState } from 'react'
import type { Category } from '@/modules/expenses/domain/Category'
import {
  findTagNamed,
  MAX_TAG_LENGTH,
  type TagInUse,
} from '@/modules/expenses/domain/Tag'
import Dialog from '@/ui/Dialog'
import { countExpenses } from '@/ui/format'
import { useLedger } from '@/ui/ledger/LedgerProvider'

interface TagDialogProps {
  category: Category
  /** Null to add a new one. */
  current: TagInUse | null
  onClose: () => void
}

const NAME_IS_MISSING = 'Escribe un nombre.'
const COULD_NOT_SAVE = 'No se ha podido guardar en este dispositivo.'

export default function TagDialog({
  category,
  current,
  onClose,
}: TagDialogProps) {
  const { tags, createTag, renameTag, removeTag } = useLedger()
  const dialog = useRef<HTMLDialogElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const [error, setError] = useState('')

  // Once the dialog is open: autoFocus would be too early.
  useEffect(() => input.current?.focus(), [])

  /** Closes unless there is something to say. */
  const run = async (work: () => Promise<string | void>) => {
    try {
      const problem = await work()
      if (problem) setError(problem)
      else dialog.current?.close()
    } catch (error) {
      console.error('Could not change the tag', error)
      setError(COULD_NOT_SAVE)
    }
  }

  const alreadyThere = `Ya hay una etiqueta con ese nombre en ${category.label}.`

  const create = async (name: string) => {
    const known = findTagNamed(tags, category.id, name)
    if (known && !known.isDeleted) return alreadyThere
    if (!(await createTag(category.id, name))) return NAME_IS_MISSING
  }

  const rename = async ({ tag }: TagInUse, name: string) => {
    const result = await renameTag(tag, name)
    if (result === 'invalid') return NAME_IS_MISSING
    if (result === 'taken') return alreadyThere
    if (result === 'taken-by-deleted') {
      return 'Ese nombre es de una etiqueta borrada que aún tienen algunos gastos. Para recuperarla, añádela de nuevo.'
    }
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const name = String(new FormData(event.currentTarget).get('name') ?? '')
    void run(() => (current ? rename(current, name) : create(name)))
  }

  const handleRemove = ({ tag, uses }: TagInUse) => {
    const kept =
      uses === 0
        ? ''
        : uses === 1
          ? ' El gasto que la tiene la conservará.'
          : ` Los ${uses} gastos que la tienen la conservarán.`
    const question = `¿Borrar «${tag.name}»? Dejará de salir al apuntar.${kept}`
    if (confirm(question)) void run(() => removeTag(tag))
  }

  return (
    <Dialog
      ref={dialog}
      title={`${current ? 'Etiqueta' : 'Nueva etiqueta'} de ${category.label}`}
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="mt-4 space-y-5">
        <div>
          <label htmlFor="tag-name" className="mb-1.5 block font-medium">
            Nombre
          </label>
          <input
            ref={input}
            id="tag-name"
            name="name"
            autoComplete="off"
            maxLength={MAX_TAG_LENGTH}
            defaultValue={current?.tag.name}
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
          {current && current.uses > 0 && (
            <p id="tag-help" className="text-muted mt-1.5 text-sm">
              La {current.uses === 1 ? 'tiene' : 'tienen'}{' '}
              {countExpenses(current.uses)}. El nombre nuevo se verá también
              ahí.
            </p>
          )}
        </div>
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
