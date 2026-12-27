import { requireSession } from '@/modules/auth/infrastructure/next/session'
import ChartsView from '@/ui/charts/ChartsView'

export default async function ChartsPage() {
  await requireSession()
  return <ChartsView />
}
