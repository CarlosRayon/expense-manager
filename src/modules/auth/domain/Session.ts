const DURATION_IN_DAYS = 30
const DAY_IN_MS = 24 * 60 * 60 * 1000

/** Proof that someone in the household has logged in. */
export class Session {
  private constructor(readonly expiresAt: Date) {}

  static start(now: Date): Session {
    return new Session(new Date(now.getTime() + DURATION_IN_DAYS * DAY_IN_MS))
  }

  static restore(expiresAt: Date): Session {
    return new Session(expiresAt)
  }

  isActive(now: Date): boolean {
    return now.getTime() < this.expiresAt.getTime()
  }
}
