import type { Session } from './Session'

/** Port: turns sessions into tamper-proof tokens and back. */
export interface SessionTokens {
  issue(session: Session): Promise<string>
  /** Returns null when the token is not one we issued. */
  read(token: string): Promise<Session | null>
}
