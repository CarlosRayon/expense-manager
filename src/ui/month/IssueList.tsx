import type { ImportIssue } from '@/modules/expenses/application/importKeepNote'
import { labelOf, nameOf } from '@/ui/format'

const EXPLANATIONS: Record<ImportIssue['kind'], string> = {
  'unknown-category': 'No se ha añadido: el concepto no existe.',
  'ignored-line': 'No se ha añadido: no se sabe de quién o de qué es.',
  unreadable: 'No se ha añadido: no se entiende el importe.',
  'missing-plus': 'Se ha añadido todo, pero parece que falta un «+».',
}

export default function IssueList({ issues }: { issues: ImportIssue[] }) {
  return (
    <ul className="bg-warn-surface text-warn space-y-2 rounded-xl px-4 py-3 text-sm">
      {issues.map((issue, index) => (
        <li key={index}>
          {'person' in issue &&
            `${labelOf(issue.category)}, ${nameOf(issue.person)}: `}
          <strong className="break-words">{issue.text}</strong>
          <br />
          {EXPLANATIONS[issue.kind]}
        </li>
      ))}
    </ul>
  )
}
