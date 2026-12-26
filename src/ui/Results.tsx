'use client'

import type { SheetIssue } from '@/modules/expenses/application/calculateBalance'
import { CATEGORIES } from '@/modules/expenses/domain/Category'
import type { Money } from '@/modules/expenses/domain/Money'
import type { MonthlyBalance } from '@/modules/expenses/domain/MonthlyBalance'
import { PEOPLE, type PersonId } from '@/modules/expenses/domain/Person'
import IssueList from '@/ui/IssueList'

interface ResultsProps {
  balance: MonthlyBalance
  issues: SheetIssue[]
}

const euros = new Intl.NumberFormat('es-ES', {
  style: 'currency',
  currency: 'EUR',
})
const formatCurrency = (amount: Money) => euros.format(amount.toEuros())

const nameOf = (id: PersonId) => PEOPLE.find((person) => person.id === id)?.name

export default function Results({ balance, issues }: ResultsProps) {
  const { settlement } = balance

  return (
    <section className="rounded-lg bg-white p-6 shadow-lg md:p-8">
      <h2 className="mb-6 text-center text-3xl font-bold text-gray-800">
        Balance de Gastos
      </h2>
      <IssueList issues={issues} />

      {/* Resumen Total */}
      <div className="mb-6 grid grid-cols-1 gap-4 text-center md:grid-cols-2">
        <div className="rounded-lg bg-blue-50 p-4">
          <h3 className="text-lg font-semibold text-blue-800">
            Total Pagado por Carlos
          </h3>
          <p className="text-2xl font-bold text-blue-600">
            {formatCurrency(balance.paid.carlos)}
          </p>
        </div>
        <div className="rounded-lg bg-pink-50 p-4">
          <h3 className="text-lg font-semibold text-pink-800">
            Total Pagado por Inés
          </h3>
          <p className="text-2xl font-bold text-pink-600">
            {formatCurrency(balance.paid.ines)}
          </p>
        </div>
      </div>

      {/* Resumen Global Total */}
      <div className="mb-6 rounded-lg bg-gray-100 p-4 text-center">
        <h3 className="text-lg font-semibold text-gray-800">
          Gasto Total Combinado
        </h3>
        <p className="text-2xl font-bold text-gray-700">
          {formatCurrency(balance.total)}
        </p>
      </div>

      {/* Balance por Concepto */}
      <div className="mb-6">
        <h3 className="mb-4 text-2xl font-semibold text-gray-700">
          Balance por Concepto
        </h3>
        <ul className="space-y-2 divide-y divide-gray-200">
          {balance.categories.map(({ category, paid, difference }) => {
            const label = CATEGORIES.find(({ id }) => id === category)?.label

            // Determine color for difference
            let diffColor = 'text-gray-500'
            if (difference.cents > 0) diffColor = 'text-green-600' // Carlos paid more
            if (difference.cents < 0) diffColor = 'text-red-600' // Inés paid more

            return (
              <li
                key={category}
                className="flex items-center justify-between py-3"
              >
                <div>
                  <span className="font-semibold text-gray-800">{label}</span>
                  <div className="text-sm text-gray-600">
                    Carlos: {formatCurrency(paid.carlos)} | Inés:{' '}
                    {formatCurrency(paid.ines)}
                  </div>
                </div>
                <span className={`text-lg font-medium ${diffColor}`}>
                  Dif: {formatCurrency(difference)}
                </span>
              </li>
            )
          })}
        </ul>
      </div>

      {/* Balance Final */}
      <div>
        <h3 className="mb-4 text-2xl font-semibold text-gray-700">
          Balance Final
        </h3>
        <div
          className={`rounded-lg p-4 text-center text-xl font-bold ${
            settlement
              ? 'bg-blue-100 text-blue-800'
              : 'bg-green-100 text-green-700'
          }`}
        >
          {settlement ? (
            <p>
              {nameOf(settlement.from)} debe a {nameOf(settlement.to)} un total
              de
              <span className="mt-1 block text-2xl">
                {formatCurrency(settlement.amount)}
              </span>
            </p>
          ) : (
            <p>¡Gastos perfectamente equilibrados!</p>
          )}
        </div>
      </div>
    </section>
  )
}
