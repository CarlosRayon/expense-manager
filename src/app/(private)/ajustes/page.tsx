import { requireSession } from '@/modules/auth/infrastructure/next/session'
import SettingsMenu from '@/ui/settings/SettingsMenu'

export default async function SettingsPage() {
  await requireSession()
  return <SettingsMenu />
}
