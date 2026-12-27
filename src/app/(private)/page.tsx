import { requireSession } from '@/modules/auth/infrastructure/next/session'
import MonthView from '@/ui/month/MonthView'

export default async function MonthPage() {
  await requireSession()
  return <MonthView />
}
