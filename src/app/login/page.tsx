import { redirect } from 'next/navigation'
import { hasSession } from '@/modules/auth/infrastructure/next/session'
import LoginForm from '@/ui/LoginForm'
import ThemeToggle from '@/ui/ThemeToggle'

export default async function LoginPage() {
  if (await hasSession()) redirect('/')

  return (
    <main className="mx-auto max-w-sm px-4 pt-16 md:pt-28">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold tracking-tight">
          Calculadora de gastos
        </h1>
        <ThemeToggle />
      </div>
      <LoginForm />
    </main>
  )
}
