import 'server-only'

import { database } from '@/modules/shared/infrastructure/database'
import { SystemClock } from '@/modules/shared/infrastructure/SystemClock'
import { ListMonths } from '../application/ListMonths'
import { SaveMonth } from '../application/SaveMonth'
import { SettleMonth } from '../application/SettleMonth'
import { PostgresMonthlyAccounts } from './postgres/PostgresMonthlyAccounts'

/** Composition root: the only place that chooses the expenses adapters. */
export function expensesUseCases() {
  const accounts = new PostgresMonthlyAccounts(database())

  return {
    listMonths: new ListMonths(accounts),
    saveMonth: new SaveMonth(accounts),
    settleMonth: new SettleMonth(accounts, new SystemClock()),
  }
}
