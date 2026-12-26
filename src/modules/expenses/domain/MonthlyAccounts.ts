import type { Month } from './Month'
import type { MonthlyAccount } from './MonthlyAccount'

/** Port: where the monthly accounts are kept. */
export interface MonthlyAccounts {
  find(month: Month): Promise<MonthlyAccount | null>
  /** Newest first. */
  all(): Promise<MonthlyAccount[]>
  /** Creates the month or replaces it as a whole. */
  save(account: MonthlyAccount): Promise<void>
}
