import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { Shield } from 'lucide-react'
import { appName } from '@/lib/brand'
import { getPageMember } from '@/modules/auth/server'
import { LoginForm } from './login-form'

export const metadata: Metadata = { title: `Ingresar · ${appName}` }

export default async function LoginPage() {
  if (await getPageMember()) redirect('/')
  return (
    <main className="grid min-h-dvh place-items-center bg-[radial-gradient(ellipse_at_50%_38%,#f3a6c122,transparent_62%),#101014] px-5 py-10">
      <section className="w-full max-w-sm rounded-2xl border border-primary/25 bg-card p-6 shadow-2xl shadow-black/40 sm:p-9">
        <div className="mb-6 grid size-12 place-items-center rounded-xl border border-primary/25 bg-primary/10 text-primary">
          <Shield size={23} fill="currentColor" aria-hidden="true" />
        </div>
        <h1 className="text-4xl font-bold tracking-tight text-primary">
          {appName}
        </h1>
        <p className="mt-2 mb-6 text-sm text-muted-foreground">
          Ingresa con el código de tu equipo.
        </p>
        <LoginForm />
      </section>
    </main>
  )
}
