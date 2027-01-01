import { requireSession } from '@/modules/auth/infrastructure/next/session'
import NotebookView from '@/ui/notebook/NotebookView'

export default async function NotebookPage() {
  await requireSession()
  return <NotebookView />
}
