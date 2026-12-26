import type { Clock } from '@/modules/shared/domain/Clock'
import type { PasswordVerifier } from '../domain/PasswordVerifier'
import { Session } from '../domain/Session'
import type { SessionTokens } from '../domain/SessionTokens'

export type LogInResult =
  { ok: true; token: string; expiresAt: Date } | { ok: false }

export class LogIn {
  constructor(
    private readonly passwords: PasswordVerifier,
    private readonly tokens: SessionTokens,
    private readonly clock: Clock
  ) {}

  async execute(password: string): Promise<LogInResult> {
    if (!(await this.passwords.verify(password))) return { ok: false }

    const session = Session.start(this.clock.now())
    return {
      ok: true,
      token: await this.tokens.issue(session),
      expiresAt: session.expiresAt,
    }
  }
}
