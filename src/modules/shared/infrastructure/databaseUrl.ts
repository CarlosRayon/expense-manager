/**
 * Previews have their own database and never fall back to the real one, so
 * trying something out cannot touch the real accounts.
 */
export function databaseUrl(env: Record<string, string | undefined>): string {
  const name =
    env.VERCEL_ENV === 'preview' ? 'PREVIEW_DATABASE_URL' : 'DATABASE_URL'
  const url = env[name]
  if (!url) throw new Error(`${name} is not set`)
  // Neon gives "require", which the next version of pg will check less.
  return url.replace(
    /\bsslmode=(prefer|require|verify-ca)\b/,
    'sslmode=verify-full'
  )
}
