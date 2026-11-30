'use client'

import { useState, type FormEvent } from 'react'
import { Button } from '@/components/ui/button'

export function LoginForm() {
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending) return
    const code = new FormData(event.currentTarget).get('code')
    setPending(true)
    setError('')
    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code }),
      })
      if (response.ok) {
        window.location.replace('/')
        return
      }
      const body = await response.json().catch(() => null)
      setError(body?.message ?? 'No se pudo ingresar. Vuelve a intentar.')
    } catch {
      setError('No se pudo conectar. Revisa tu conexión y vuelve a intentar.')
    }
    setPending(false)
  }

  return (
    <form
      method="post"
      onSubmit={submit}
      className="grid gap-4"
      aria-busy={pending}
    >
      <div className="grid gap-2">
        <label htmlFor="access-code" className="text-sm font-medium">
          Código compartido
        </label>
        <input
          id="access-code"
          name="code"
          type="password"
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          required
          maxLength={256}
          disabled={pending}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? 'login-error' : undefined}
          className="h-11 rounded-lg border border-border bg-background px-3 text-base outline-none focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/30"
        />
      </div>
      {error && (
        <p role="alert" id="login-error" className="text-sm text-primary">
          {error}
        </p>
      )}
      <Button
        type="submit"
        disabled={pending}
        className="h-11 w-full font-semibold"
      >
        {pending ? 'Ingresando…' : 'Ingresar'}
      </Button>
    </form>
  )
}
