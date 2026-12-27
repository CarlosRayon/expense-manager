import type { Clock } from '@/modules/shared/domain/Clock'
import { isAttemptAllowed, type LogInAttempts } from '../domain/LogInAttempts'
import type { PasswordVerifier } from '../domain/PasswordVerifier'
import { Session } from '../domain/Session'
import type { SessionTokens } from '../domain/SessionTokens'

export type LogInResult =
  | { ok: true; token: string; expiresAt: Date }
  | { ok: false; reason: 'wrong-password' | 'too-many-attempts' }

export class LogIn {
  constructor(
    private readonly passwords: PasswordVerifier,
    private readonly attempts: LogInAttempts,
    private readonly tokens: SessionTokens,
    private readonly clock: Clock
  ) {}

  /** The source is where the attempt comes from, like an IP address. */
  async execute(password: string, source: string): Promise<LogInResult> {
    const now = this.clock.now()
    if (!(await isAttemptAllowed(this.attempts, source, now))) {
      return { ok: false, reason: 'too-many-attempts' }
    }
    if (!(await this.passwords.verify(password))) {
      return { ok: false, reason: 'wrong-password' }
    }
    await this.attempts.clear(source)

    const session = Session.start(now)
    return {
      ok: true,
      token: await this.tokens.issue(session),
      expiresAt: session.expiresAt,
    }
  }
}
