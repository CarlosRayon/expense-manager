// Applies pending migrations. Vercel runs it before each build.
import { drizzle } from 'drizzle-orm/node-postgres'
import { migrate } from 'drizzle-orm/node-postgres/migrator'
import { databaseUrl } from '../src/modules/shared/infrastructure/databaseUrl.ts'

const db = drizzle(databaseUrl(process.env))
try {
  await migrate(db, { migrationsFolder: 'migrations' })
  console.log('Database is up to date')
} finally {
  await db.$client.end()
}
