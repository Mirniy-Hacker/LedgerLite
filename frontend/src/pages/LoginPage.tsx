import { motion } from 'motion/react'
import { useState } from 'react'
import { useLogin } from '@/api/queries'
import { t } from '@/i18n'
import { shell } from '@/i18n/messages/shell'
import { Field, FormError, SubmitButton, useFormErrors } from '@/components/fields'
import { LanguageButton } from '@/components/LanguageMenu'
import { Logo } from '@/components/Logo'

export function LoginPage() {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const errors = useFormErrors()
  const login = useLogin()

  return (
    <main className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center px-5 py-10">
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
        <div className="flex items-center justify-between">
          <Logo className="text-xl" />
          <LanguageButton onChange={() => errors.set({})} />
        </div>
        <h1 className="mt-8 text-2xl font-semibold tracking-tight">{t(shell.signInTitle)}</h1>
        <p className="text-muted mt-1.5">{t(shell.signInNote)}</p>
        <form
          ref={errors.form}
          noValidate
          className="bg-surface shadow-surface mt-6 grid gap-4 rounded-2xl p-5"
          onSubmit={(event) => {
            event.preventDefault()
            const invalid = errors.set({
              username: !username.trim() && t(shell.enterUsername),
              password: !password && t(shell.enterPassword),
            })
            if (invalid || login.isPending) return
            login.mutate(
              { username: username.trim(), password },
              { onError: (error) => errors.fromServer(error, ['username', 'password']) },
            )
          }}
        >
          <Field
            label={t(shell.username)}
            value={username}
            onChange={(value) => {
              setUsername(value)
              errors.clear('username')
            }}
            error={errors.fields.username}
            autoComplete="username"
            autoCapitalize="none"
          />
          <Field
            label={t(shell.password)}
            type="password"
            value={password}
            onChange={(value) => {
              setPassword(value)
              errors.clear('password')
            }}
            error={errors.fields.password}
            autoComplete="current-password"
          />
          <FormError>{errors.general}</FormError>
          <SubmitButton request={login}>{t(shell.signIn)}</SubmitButton>
        </form>
      </motion.div>
    </main>
  )
}
