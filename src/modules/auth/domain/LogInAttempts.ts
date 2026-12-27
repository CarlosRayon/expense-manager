/** Port: counts who has tried to log in lately. */
export interface LogInAttempts {
  /**
   * Counts one more and answers how many there are. Those of a source are
   * forgotten together, once the first one is older than `since`.
   */
  add(source: string, now: Date, since: Date): Promise<number>
  clear(source: string): Promise<void>
}

const WINDOW_IN_MS = 15 * 60 * 1000
const MAX_PER_SOURCE = 10
/** Stops whoever tries from many addresses at once. */
const MAX_IN_TOTAL = 100
const EVERYONE = 'everyone'

/** Counts the attempt before looking at the credentials, so none slips through. */
export async function isAttemptAllowed(
  attempts: LogInAttempts,
  source: string,
  now: Date
): Promise<boolean> {
  const since = new Date(now.getTime() - WINDOW_IN_MS)
  return (
    (await attempts.add(source, now, since)) <= MAX_PER_SOURCE &&
    (await attempts.add(EVERYONE, now, since)) <= MAX_IN_TOTAL
  )
}
