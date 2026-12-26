import type { ImportIssue } from '@/modules/expenses/application/importKeepNote'
import { CATEGORIES } from '@/modules/expenses/domain/Category'
import { nameOf } from '@/ui/format'
import { EXPLANATIONS } from './issues'

export default function IssueList({ issues }: { issues: ImportIssue[] }) {
  return (
    <ul className="bg-warn-surface text-warn space-y-2 rounded-xl px-4 py-3 text-sm">
      {issues.map((issue, index) => (
        <li key={index}>
          {locate(issue)}
          <strong className="break-words">{issue.text}</strong>
          <br />
          {EXPLANATIONS[issue.kind]}
        </li>
      ))}
    </ul>
  )
}

function locate(issue: ImportIssue): string {
  if (!('person' in issue)) return ''
  const category = CATEGORIES.find(({ id }) => id === issue.category)
  return `${category?.label}, ${nameOf(issue.person)}: `
}
