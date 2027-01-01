import type { MemberId } from '@/modules/auth/domain/Member'
import type { PrivateExpense } from './PrivateExpense'

export interface NotebookRequest {
  /** Who wrote the changes. Null when the device does not know who it is. */
  member: MemberId | null
  changes: PrivateExpense[]
}

export interface NotebookReply {
  /** Who is logged in, which can be someone else. */
  member: MemberId
  /** Theirs only. Deleted ones included: so the device knows they arrived. */
  expenses: PrivateExpense[]
}

/** Port: how a device talks to the server. */
export interface NotebookServer {
  sync(request: NotebookRequest): Promise<NotebookReply>
}
