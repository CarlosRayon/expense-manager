import type { MemberId } from '@/modules/auth/domain/Member'
import type { NotebookReply, NotebookRequest } from '../domain/NotebookServer'
import type { PrivateExpenses } from '../domain/PrivateExpenses'

/** Server side. The member is the one of the session, never of the request. */
export class SyncNotebook {
  constructor(private readonly expenses: PrivateExpenses) {}

  async execute(
    member: MemberId,
    request: NotebookRequest
  ): Promise<NotebookReply> {
    // What someone else left waiting on the device is not of this person.
    if (request.member === member) {
      await this.expenses.save(member, request.changes)
    }
    return { member, expenses: await this.expenses.of(member) }
  }
}
