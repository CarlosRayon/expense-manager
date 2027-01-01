import type { MemberId } from '@/modules/auth/domain/Member'
import type { PrivateExpense } from './PrivateExpense'

/** Port: where the server keeps them. Always those of a single person. */
export interface PrivateExpenses {
  /** Deleted ones included. */
  of(member: MemberId): Promise<PrivateExpense[]>
  /** Never touches an expense of someone else, even with the same id. */
  save(member: MemberId, expenses: readonly PrivateExpense[]): Promise<void>
}
