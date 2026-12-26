import {
  type AmountIssue,
  parseAmountExpression,
} from '../domain/AmountExpression'
import { CATEGORIES, type CategoryId } from '../domain/Category'
import type { ExpenseSheet } from '../domain/ExpenseSheet'
import { Money } from '../domain/Money'
import { balanceMonth, type MonthlyBalance } from '../domain/MonthlyBalance'
import type { PersonId } from '../domain/Person'

export interface SheetIssue extends AmountIssue {
  person: PersonId
  category: CategoryId
}

export interface CalculatedBalance {
  balance: MonthlyBalance
  issues: SheetIssue[]
}

export function calculateBalance(sheet: ExpenseSheet): CalculatedBalance {
  const issues: SheetIssue[] = []

  const paidBy = (person: PersonId, category: CategoryId) => {
    const expression = parseAmountExpression(sheet[person][category] ?? '')
    issues.push(
      ...expression.issues.map((issue) => ({ ...issue, person, category }))
    )
    return Money.sum(expression.amounts.map(({ amount }) => amount))
  }

  const balance = balanceMonth(
    CATEGORIES.map(({ id }) => ({
      category: id,
      paid: { carlos: paidBy('carlos', id), ines: paidBy('ines', id) },
    }))
  )
  return { balance, issues }
}
