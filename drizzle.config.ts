import { defineConfig } from 'drizzle-kit'

export default defineConfig({
  dialect: 'postgresql',
  schema: './src/modules/*/infrastructure/postgres/schema.ts',
  out: './migrations',
})
