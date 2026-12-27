import { requireSession } from '@/modules/auth/infrastructure/next/session'
import TagManager from '@/ui/settings/TagManager'

export default async function TagsPage() {
  await requireSession()
  return <TagManager />
}
