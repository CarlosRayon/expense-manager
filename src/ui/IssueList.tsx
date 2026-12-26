import type { ImportIssue } from '@/modules/expenses/application/importKeepNote'
import { CATEGORIES } from '@/modules/expenses/domain/Category'
import { PEOPLE } from '@/modules/expenses/domain/Person'

const EXPLANATIONS: Record<ImportIssue['kind'], string> = {
  'unknown-category': 'No se ha sumado: el concepto no existe.',
  'ignored-line': 'No se ha sumado: no se sabe de quién o de qué es.',
  unreadable: 'No se ha sumado: no se entiende el importe.',
  'missing-plus': 'Se ha sumado todo, pero parece que falta un «+».',
}

function locate(issue: ImportIssue): string {
  if (!('person' in issue)) return ''
  const person = PEOPLE.find(({ id }) => id === issue.person)
  const category = CATEGORIES.find(({ id }) => id === issue.category)
  return `${category?.label}, ${person?.name}: `
}

export default function IssueList({ issues }: { issues: ImportIssue[] }) {
  if (issues.length === 0) return null

  return (
    <div
      role="alert"
      className="my-4 rounded-md border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900"
    >
      <p className="font-semibold">
        Revisa esto antes de dar la cuenta por buena:
      </p>
      <ul className="mt-2 list-disc space-y-1 pl-5">
        {issues.map((issue, index) => (
          <li key={index}>
            {locate(issue)}
            <strong className="break-words">{issue.text}</strong>
            <br />
            {EXPLANATIONS[issue.kind]}
          </li>
        ))}
      </ul>
    </div>
  )
}
