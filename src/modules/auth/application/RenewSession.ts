import type { Clock } from '@/modules/shared/domain/Clock'
import type { MemberId } from '../domain/Member'
import { Session } from '../domain/Session'
import type { SessionTokens } from '../domain/SessionTokens'

export class RenewSession {
  constructor(
    private readonly tokens: SessionTokens,
    private readonly clock: Clock
  ) {}

  /** Null when the session is no longer active. */
  async execute(
    token: string
  ): Promise<{ token: string; expiresAt: Date; memberId: MemberId } | null> {
    const now = this.clock.now()
    const current = await this.tokens.read(token)
    if (!current?.isActive(now)) return null

    const session = Session.start(current.memberId, now)
    return {
      token: await this.tokens.issue(session),
      expiresAt: session.expiresAt,
      memberId: session.memberId,
    }
  }
}
