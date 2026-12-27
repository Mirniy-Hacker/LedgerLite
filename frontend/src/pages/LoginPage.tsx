import { motion } from 'motion/react'
import { useState } from 'react'
import { useLogin } from '@/api/queries'
import { Field, FormError, SubmitButton, useFormErrors } from '@/components/fields'
import { Logo } from '@/components/Logo'

export function LoginPage() {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const errors = useFormErrors()
  const login = useLogin()

  return (
    <main className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center px-5 py-10">
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
        <Logo className="text-xl" />
        <h1 className="mt-8 text-2xl font-semibold tracking-tight">Вход</h1>
        <p className="text-muted mt-1.5">Счета, оплаты и долги клиентов в одном месте.</p>
        <form
          ref={errors.form}
          noValidate
          className="bg-surface shadow-surface mt-6 grid gap-4 rounded-2xl p-5"
          onSubmit={(event) => {
            event.preventDefault()
            const invalid = errors.set({
              username: !username.trim() && 'Введите логин',
              password: !password && 'Введите пароль',
            })
            if (invalid || login.isPending) return
            login.mutate(
              { username: username.trim(), password },
              { onError: (error) => errors.fromServer(error, ['username', 'password']) },
            )
          }}
        >
          <Field
            label="Логин"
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
            label="Пароль"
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
          <SubmitButton isPending={login.isPending}>Войти</SubmitButton>
        </form>
      </motion.div>
    </main>
  )
}
