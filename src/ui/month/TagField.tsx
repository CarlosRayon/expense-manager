'use client'

import type { CategoryId } from '@/modules/expenses/domain/Category'
import { type Tag, tagsInUse } from '@/modules/expenses/domain/Tag'
import { labelOf } from '@/ui/format'
import { useLedger } from '@/ui/ledger/LedgerProvider'
import TagPicker, { type TagChoice } from '@/ui/TagPicker'

interface TagFieldProps {
  category: CategoryId
  /** The one the expense already had, to offer it even if it was deleted. */
  current: Tag | undefined
  choice: TagChoice
  onChange: (choice: TagChoice) => void
}

export default function TagField({
  category,
  current,
  choice,
  onChange,
}: TagFieldProps) {
  const { tags, expenses } = useLedger()
  const offered = tagsInUse(tags, category, expenses).map(({ tag }) => tag)
  if (current?.isDeleted && current.category === category) offered.push(current)

  return (
    <TagPicker
      label={`Etiqueta de ${labelOf(category)}`}
      offered={offered}
      choice={choice}
      onChange={onChange}
    />
  )
}
