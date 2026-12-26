import type { Clock } from '@/modules/shared/domain/Clock'
import type { SessionTokens } from '../domain/SessionTokens'

export class VerifySession {
  constructor(
    private readonly tokens: SessionTokens,
    private readonly clock: Clock
  ) {}

  async execute(token: string): Promise<boolean> {
    const session = await this.tokens.read(token)
    return session?.isActive(this.clock.now()) ?? false
  }
}
