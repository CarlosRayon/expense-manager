import {
  formatAmountExpression,
  parseAmountExpression,
} from './AmountExpression'
import { CATEGORIES, type CategoryId } from './Category'
import { emptySheet, type ExpenseSheet } from './ExpenseSheet'
import type { Money } from './Money'
import { PEOPLE, type PersonId } from './Person'

export interface Expense {
  person: PersonId
  category: CategoryId
  /** Negative for refunds, never zero. */
  amount: Money
  comment: string | null
}

export function expensesFromSheet(sheet: ExpenseSheet): Expense[] {
  return CATEGORIES.flatMap(({ id: category }) =>
    PEOPLE.flatMap(({ id: person }) =>
      parseAmountExpression(sheet[person][category] ?? '')
        .amounts.filter(({ amount }) => amount.cents !== 0)
        .map((written) => ({ person, category, ...written }))
    )
  )
}

export function sheetFromExpenses(expenses: readonly Expense[]): ExpenseSheet {
  const sheet = emptySheet()
  for (const { id: person } of PEOPLE) {
    for (const { id: category } of CATEGORIES) {
      const text = formatAmountExpression(
        expenses.filter(
          (expense) =>
            expense.person === person && expense.category === category
        )
      )
      if (text) sheet[person][category] = text
    }
  }
  return sheet
}
