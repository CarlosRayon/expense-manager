import type { MemberId } from './Member'

const DURATION_IN_DAYS = 30
const DAY_IN_MS = 24 * 60 * 60 * 1000

/** Proof that a member of the household has logged in. */
export class Session {
  private constructor(
    readonly memberId: MemberId,
    readonly expiresAt: Date
  ) {}

  static start(memberId: MemberId, now: Date): Session {
    return new Session(
      memberId,
      new Date(now.getTime() + DURATION_IN_DAYS * DAY_IN_MS)
    )
  }

  static restore(memberId: MemberId, expiresAt: Date): Session {
    return new Session(memberId, expiresAt)
  }

  isActive(now: Date): boolean {
    return now.getTime() < this.expiresAt.getTime()
  }
}
