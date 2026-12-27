import type { MemberId } from './Member'

/** Port: decides who an email and a password belong to. */
export interface CredentialsVerifier {
  /** Null when they are not right, without saying which of the two is wrong. */
  verify(email: string, password: string): Promise<MemberId | null>
}
