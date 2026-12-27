'use client'

import { ChevronLeft, Plus } from 'lucide-react'
import Link from 'next/link'
import { useState } from 'react'
import { CATEGORIES, type Category } from '@/modules/expenses/domain/Category'
import { type TagInUse, tagsInUse } from '@/modules/expenses/domain/Tag'
import { CATEGORY_ICONS } from '@/ui/categoryIcons'
import { countExpenses } from '@/ui/format'
import { useLedger } from '@/ui/ledger/LedgerProvider'
import TagDialog from './TagDialog'

interface Editing {
  category: Category
  /** Null to add a new one. */
  current: TagInUse | null
}

export default function TagManager() {
  const { ledger, tags, expenses } = useLedger()
  const [editing, setEditing] = useState<Editing | null>(null)

  const groups = CATEGORIES.map((category) => ({
    category,
    tags: tagsInUse(tags, category.id, expenses),
  }))
  // The ones that have tags are the ones that matter here.
  const sorted = [
    ...groups.filter(({ tags }) => tags.length > 0),
    ...groups.filter(({ tags }) => tags.length === 0),
  ]

  return (
    <div className="max-w-2xl">
      <Link
        href="/ajustes"
        prefetch
        className="text-muted hover:text-ink -ml-1 inline-flex min-h-11 items-center gap-1 font-medium"
      >
        <ChevronLeft aria-hidden className="size-5" />
        Ajustes
      </Link>
      <h1 className="text-2xl font-bold">Etiquetas</h1>
      <p className="text-muted mt-1 mb-4">
        Agrupan los gastos dentro de cada concepto. Toca una para cambiarle el
        nombre o borrarla.
      </p>
      {ledger && (
        <ul className="card divide-line divide-y px-4 md:px-6">
          {sorted.map(({ category, tags }) => {
            const Icon = CATEGORY_ICONS[category.id]
            return (
              <li key={category.id} className="py-3">
                <div className="flex items-center gap-3">
                  <span className="bg-field grid size-10 shrink-0 place-items-center rounded-xl">
                    <Icon aria-hidden className="size-5" />
                  </span>
                  <h2 className="font-semibold">{category.label}</h2>
                  <button
                    onClick={() => setEditing({ category, current: null })}
                    aria-label={`Añadir etiqueta de ${category.label}`}
                    className="border-line hover:bg-field ml-auto grid size-11 shrink-0 place-items-center rounded-xl border"
                  >
                    <Plus aria-hidden className="size-5" />
                  </button>
                </div>
                {tags.length > 0 && (
                  <ul className="mt-3 flex flex-wrap gap-2">
                    {tags.map((current) => (
                      <li key={current.tag.id} className="max-w-full">
                        <button
                          onClick={() => setEditing({ category, current })}
                          className="bg-field border-line hover:border-muted flex min-h-11 max-w-full items-center gap-2 rounded-xl border px-3.5"
                        >
                          <span className="truncate font-medium">
                            {current.tag.name}
                          </span>
                          <span className="text-muted shrink-0 text-sm">
                            {countExpenses(current.uses)}
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            )
          })}
        </ul>
      )}
      {editing && <TagDialog {...editing} onClose={() => setEditing(null)} />}
    </div>
  )
}
