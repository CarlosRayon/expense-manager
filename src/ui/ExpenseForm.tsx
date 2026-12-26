'use client'

import { CATEGORIES, type CategoryId } from '@/modules/expenses/domain/Category'
import type { ExpenseSheet } from '@/modules/expenses/domain/ExpenseSheet'
import { PEOPLE, type PersonId } from '@/modules/expenses/domain/Person'

interface ExpenseFormProps {
  sheet: ExpenseSheet
  onChange: (person: PersonId, category: CategoryId, text: string) => void
  onCalculate: () => void
}

const PLACEHOLDERS: Partial<Record<CategoryId, string>> = {
  casa: 'Ej: 450€ + 10,50€',
  luz: 'Ej: 50,20€',
  gas: 'Ej: 30,15€ + 5€',
  internet: 'Ej: 29,99€',
  compras: 'Ej: 15€ + 22,10€ + 5€',
}

const STYLES: Record<PersonId, { title: string; input: string }> = {
  carlos: {
    title: 'text-blue-600',
    input: 'focus:border-blue-500 focus:ring-blue-500',
  },
  ines: {
    title: 'text-pink-600',
    input: 'focus:border-pink-500 focus:ring-pink-500',
  },
}

export default function ExpenseForm({
  sheet,
  onChange,
  onCalculate,
}: ExpenseFormProps) {
  return (
    <form
      id="expense-form"
      onSubmit={(event) => {
        event.preventDefault()
        onCalculate()
      }}
    >
      <div className="mb-8 grid grid-cols-1 gap-6 md:grid-cols-2 md:gap-8">
        {PEOPLE.map((person) => (
          <section
            key={person.id}
            className="rounded-lg bg-white p-6 shadow-lg"
          >
            <h2
              className={`mb-6 border-b pb-2 text-2xl font-semibold ${STYLES[person.id].title}`}
            >
              Gastos de {person.name}
            </h2>
            <div className="space-y-4">
              {CATEGORIES.map((category) => {
                const inputId = `${person.id}-${category.id}`
                return (
                  <div key={category.id}>
                    <label
                      htmlFor={inputId}
                      className="mb-1 block text-sm font-medium text-gray-700"
                    >
                      {category.label}
                    </label>
                    <input
                      type="text"
                      id={inputId}
                      placeholder={PLACEHOLDERS[category.id]}
                      value={sheet[person.id][category.id] ?? ''}
                      onChange={(event) =>
                        onChange(person.id, category.id, event.target.value)
                      }
                      className={`w-full rounded-md border border-gray-300 px-3 py-2 shadow-sm focus:outline-none ${STYLES[person.id].input}`}
                    />
                  </div>
                )
              })}
            </div>
          </section>
        ))}
      </div>

      <div className="mb-8 flex justify-center">
        <button
          id="calculate-btn"
          className="w-full rounded-lg bg-blue-600 px-6 py-3 text-lg font-semibold text-white shadow-md transition duration-300 ease-in-out hover:bg-blue-700 focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 focus:outline-none md:w-1/2"
        >
          CALCULAR
        </button>
      </div>
    </form>
  )
}
