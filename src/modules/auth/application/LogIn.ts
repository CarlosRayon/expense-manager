import type { Clock } from '@/modules/shared/domain/Clock'
import type { CredentialsVerifier } from '../domain/CredentialsVerifier'
import { isAttemptAllowed, type LogInAttempts } from '../domain/LogInAttempts'
import { Session } from '../domain/Session'
import type { SessionTokens } from '../domain/SessionTokens'

export type LogInResult =
  | { ok: true; token: string; expiresAt: Date }
  | { ok: false; reason: 'wrong-credentials' | 'too-many-attempts' }

export class LogIn {
  constructor(
    private readonly credentials: CredentialsVerifier,
    private readonly attempts: LogInAttempts,
    private readonly tokens: SessionTokens,
    private readonly clock: Clock
  ) {}

  /** The source is where the attempt comes from, like an IP address. */
  async execute(
    email: string,
    password: string,
    source: string
  ): Promise<LogInResult> {
    const now = this.clock.now()
    if (!(await isAttemptAllowed(this.attempts, source, now))) {
      return { ok: false, reason: 'too-many-attempts' }
    }
    const memberId = await this.credentials.verify(email, password)
    if (!memberId) return { ok: false, reason: 'wrong-credentials' }

    await this.attempts.clear(source)

    const session = Session.start(memberId, now)
    return {
      ok: true,
      token: await this.tokens.issue(session),
      expiresAt: session.expiresAt,
    }
  }
}
