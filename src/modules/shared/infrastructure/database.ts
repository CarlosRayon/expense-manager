import 'server-only'

import { drizzle, type NodePgDatabase } from 'drizzle-orm/node-postgres'
import { Pool } from 'pg'
import { databaseUrl } from './databaseUrl'

let db: NodePgDatabase | undefined

/** Connects on first use, so building the app needs no database. */
export function database(): NodePgDatabase {
  if (!db) {
    const pool = new Pool({
      connectionString: databaseUrl(process.env),
      max: 3,
      idleTimeoutMillis: 5_000,
      connectionTimeoutMillis: 10_000,
    })
    // Without a listener, a dropped idle connection would crash the process.
    pool.on('error', (error) => console.error('Idle connection lost', error))
    db = drizzle(pool)
  }
  return db
}
