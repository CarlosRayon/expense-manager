import { redirect } from 'next/navigation'
import { hasSession } from '@/modules/auth/infrastructure/next/session'
import Header from '@/ui/Header'
import LoginForm from '@/ui/LoginForm'

export default async function LoginPage() {
  if (await hasSession()) redirect('/')

  return (
    <main className="mx-auto max-w-md p-4 pt-16 md:p-8 md:pt-24">
      <Header />
      <LoginForm />
    </main>
  )
}
