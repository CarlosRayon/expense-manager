import type { CategoryId } from '@/modules/expenses/domain/Category'
import { CATEGORY_ICONS } from './categoryIcons'
import { useCategoryLayout } from './categoryLayout'
import { labelOf } from './format'
import Option from './Option'

export default function CategoryField({
  value,
  onChange,
}: {
  value: CategoryId | null
  onChange: (category: CategoryId) => void
}) {
  const { order } = useCategoryLayout()

  return (
    <fieldset>
      <legend className="mb-1.5 font-medium">Concepto</legend>
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
        {order.map((id) => {
          const Icon = CATEGORY_ICONS[id]
          return (
            <Option
              key={id}
              name="category"
              value={id}
              required
              checked={id === value}
              onChange={() => onChange(id)}
              className="min-h-12 flex-col py-2 text-sm"
            >
              <Icon aria-hidden className="size-5" />
              {labelOf(id)}
            </Option>
          )
        })}
      </div>
    </fieldset>
  )
}
