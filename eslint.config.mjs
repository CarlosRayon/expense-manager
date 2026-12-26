import { defineConfig, globalIgnores } from 'eslint/config'
import nextVitals from 'eslint-config-next/core-web-vitals'
import nextTs from 'eslint-config-next/typescript'
import prettierConfig from 'eslint-config-prettier'

// Hexagonal architecture: dependencies only point inwards.
const forbidImports = (layer, group) => ({
  files: [`src/modules/*/${layer}/**/*.ts`],
  rules: {
    'no-restricted-imports': [
      'error',
      {
        patterns: [
          { group, message: `The ${layer} layer cannot depend on this.` },
        ],
      },
    ],
  },
})
const outside = [
  'next',
  'next/*',
  'react',
  'node:*',
  'jose',
  'drizzle-orm',
  'drizzle-orm/*',
  'pg',
  '@/app/*',
  '@/ui/*',
]

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  prettierConfig,
  forbidImports('domain', [
    ...outside,
    '**/application/**',
    '**/infrastructure/**',
  ]),
  forbidImports('application', [...outside, '**/infrastructure/**']),
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    '.next/**',
    'out/**',
    'build/**',
    'next-env.d.ts',
  ]),
])

export default eslintConfig
