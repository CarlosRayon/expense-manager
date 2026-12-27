import { eq, lte, sql } from 'drizzle-orm'
import type { PgDatabase, PgQueryResultHKT } from 'drizzle-orm/pg-core'
import type { LogInAttempts } from '../../domain/LogInAttempts'
import { logInAttempts } from './schema'

export class PostgresLogInAttempts implements LogInAttempts {
  constructor(private readonly db: PgDatabase<PgQueryResultHKT>) {}

  async add(source: string, now: Date, since: Date): Promise<number> {
    await this.db
      .delete(logInAttempts)
      .where(lte(logInAttempts.startedAt, since))
    const [{ count }] = await this.db
      .insert(logInAttempts)
      .values({ source, count: 1, startedAt: now })
      .onConflictDoUpdate({
        target: logInAttempts.source,
        set: { count: sql`${logInAttempts.count} + 1` },
      })
      .returning({ count: logInAttempts.count })
    return count
  }

  async clear(source: string): Promise<void> {
    await this.db.delete(logInAttempts).where(eq(logInAttempts.source, source))
  }
}
