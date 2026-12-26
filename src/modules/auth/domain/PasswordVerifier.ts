/** Port: decides whether a password grants access. */
export interface PasswordVerifier {
  verify(password: string): Promise<boolean>
}
