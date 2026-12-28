import { requireSession } from '@/modules/auth/infrastructure/next/session'
import RemindersView from '@/ui/reminders/RemindersView'

export default async function RemindersPage() {
  await requireSession()
  return <RemindersView />
}
