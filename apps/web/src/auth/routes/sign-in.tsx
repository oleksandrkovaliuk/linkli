import * as React from 'react'
import { useSignIn, useSignUp } from '@clerk/react'
import { returnPathOf } from '@linkly/shared'
import { Button } from '@linkly/ui/web/button'
import { Input } from '@linkly/ui/web/input'
import { OTPInput, OTPInputGroup, OTPInputSlot } from '@linkly/ui/web/otp-input'
import { Spinner } from '@linkly/ui/web/spinner'
import { createFileRoute } from '@tanstack/react-router'
import { requireSignedOut } from '@/lib/auth-gate'
import { AppPending } from '@/shell/app-pending'
import { AuthFrame } from '../components/auth-frame'
import { LegalNote, OrDivider, SignInHeader } from '../components/auth-layout'
import { GoogleMark } from '../components/google-mark'
import { openAfterSignIn, expectApp, keepReturnPath } from '../lib/finish'

type SignInSearch = {
  /** The page that asked them to sign in. */
  return_to?: string
}

export const Route = createFileRoute('/sign-in/$')({
  validateSearch: (search): SignInSearch => {
    const returnTo = returnPathOf(search.return_to, window.location.origin)
    return returnTo ? { return_to: returnTo } : {}
  },
  beforeLoad: requireSignedOut,
  pendingMs: 0,
  pendingMinMs: 0,
  pendingComponent: AppPending,
  component: SignInPage,
})

type Step =
  | { name: 'email' }
  | { name: 'password'; email: string }
  | { name: 'code'; email: string; mode: 'sign-in' | 'sign-up' }

const RESEND_SECONDS = 30
/** Both as Clerk is set up. */
const CODE_LENGTH = 6
const MIN_PASSWORD_LENGTH = 8

function errorCode(error: { code?: string; errors?: Array<{ code: string }> }): string | undefined {
  return error.errors?.[0]?.code ?? error.code
}

function SignInPage() {
  const { return_to: returnTo } = Route.useSearch()
  const { signIn, errors: signInErrors } = useSignIn()
  const { signUp, errors: signUpErrors } = useSignUp()
  const [step, setStep] = React.useState<Step>({ name: 'email' })
  const [email, setEmail] = React.useState('')
  const [password, setPassword] = React.useState('')
  const [code, setCode] = React.useState('')
  const [pending, startTransition] = React.useTransition()
  const [message, setMessage] = React.useState<string | null>(null)
  const [resendIn, setResendIn] = React.useState(0)

  React.useEffect(() => {
    if (resendIn <= 0) return
    const timer = window.setTimeout(() => setResendIn((s) => s - 1), 1000)
    return () => window.clearTimeout(timer)
  }, [resendIn])

  function errorOfStep(): string | undefined {
    if (step.name === 'email') return signInErrors?.fields?.identifier?.message
    if (step.name === 'password') return signUpErrors?.fields?.password?.message
    const errors = step.mode === 'sign-in' ? signInErrors : signUpErrors
    return errors?.fields?.code?.message
  }
  const fieldError = errorOfStep()

  function sendSignUpCode(address: string) {
    return signUp.verifications.sendEmailCode().then(({ error }) => {
      if (error) return setMessage(error.message)
      setResendIn(RESEND_SECONDS)
      setStep({ name: 'code', email: address, mode: 'sign-up' })
    })
  }

  function onEmail(event: React.FormEvent) {
    event.preventDefault()
    setMessage(null)
    startTransition(async () => {
      const address = email.trim()
      const { error } = await signIn.emailCode.sendCode({ emailAddress: address })
      if (!error) {
        setResendIn(RESEND_SECONDS)
        setStep({ name: 'code', email: address, mode: 'sign-in' })
        return
      }
      if (errorCode(error) !== 'form_identifier_not_found') return setMessage(error.message)
      const created = await signUp.create({ emailAddress: address })
      if (created.error) return setMessage(created.error.message)
      if (signUp.missingFields.includes('password'))
        return setStep({ name: 'password', email: address })
      await sendSignUpCode(address)
    })
  }

  function onPassword(event: React.FormEvent) {
    event.preventDefault()
    if (step.name !== 'password') return
    setMessage(null)
    startTransition(async () => {
      const { error } = await signUp.update({ password })
      if (error) return setMessage(error.message)
      await sendSignUpCode(step.email)
    })
  }

  async function verifySignIn(value: string) {
    const { error } = await signIn.emailCode.verifyCode({ code: value })
    if (error) return setCode('')
    if (signIn.status !== 'complete')
      return setMessage('One more step is needed to sign in. Try Google instead.')
    await signIn.finalize({ navigate: openAfterSignIn(returnTo) })
  }

  async function verifySignUp(value: string) {
    const { error } = await signUp.verifications.verifyEmailCode({ code: value })
    if (error) return setCode('')
    if (signUp.status !== 'complete')
      return setMessage(`Still missing: ${signUp.missingFields.join(', ')}`)
    await signUp.finalize({ navigate: openAfterSignIn(returnTo) })
  }

  function verify(value: string) {
    if (step.name !== 'code' || value.length < CODE_LENGTH) return
    const verifyCode = step.mode === 'sign-in' ? verifySignIn : verifySignUp
    setMessage(null)
    startTransition(() => verifyCode(value))
  }

  function resend() {
    if (step.name !== 'code') return
    startTransition(async () => {
      const { error } =
        step.mode === 'sign-in'
          ? await signIn.emailCode.sendCode({ emailAddress: step.email })
          : await signUp.verifications.sendEmailCode()
      if (error) return setMessage(error.message)
      setResendIn(RESEND_SECONDS)
    })
  }

  function withGoogle() {
    startTransition(async () => {
      expectApp()
      keepReturnPath(returnTo)
      const { error } = await signIn.sso({
        strategy: 'oauth_google',
        redirectUrl: returnTo ?? '/',
        redirectCallbackUrl: '/sso-callback',
      })
      if (error) setMessage(error.message)
    })
  }

  function back() {
    setStep({ name: 'email' })
    setCode('')
    setPassword('')
    setMessage(null)
  }

  return (
    <AuthFrame sent={step.name === 'code'}>
      {step.name === 'email' ? (
        <div className="flex flex-col gap-8">
          <SignInHeader />
          <form onSubmit={onEmail} className="flex flex-col gap-3">
            <Input
              autoFocus
              type="email"
              name="email"
              autoComplete="email"
              placeholder="stick@stickchilling.com"
              aria-label="Email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              aria-invalid={Boolean(fieldError) || undefined}
              size="lg"
            />
            <Button type="submit" size="lg" disabled={!email.includes('@') || pending}>
              {pending ? <Spinner className="size-4" /> : null}
              Continue with email
            </Button>
          </form>
          <OrDivider />
          <Button variant="outline" size="lg" onClick={withGoogle} disabled={pending}>
            <GoogleMark /> Continue with Google
          </Button>
          <LegalNote />
        </div>
      ) : step.name === 'password' ? (
        <form onSubmit={onPassword} className="flex flex-col gap-8">
          <header className="flex flex-col gap-2">
            <h2 className="font-display text-3xl font-semibold tracking-[-0.03em]">
              Create a password
            </h2>
            <p className="text-muted-foreground">
              For {step.email}. You'll still confirm it with a code.
            </p>
          </header>
          <div className="flex flex-col gap-3">
            <Input
              autoFocus
              type="password"
              autoComplete="new-password"
              aria-label="Password"
              placeholder={`At least ${MIN_PASSWORD_LENGTH} characters`}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              size="lg"
            />
            <Button
              type="submit"
              size="lg"
              disabled={password.length < MIN_PASSWORD_LENGTH || pending}
            >
              {pending ? <Spinner className="size-4" /> : null}
              Continue
            </Button>
          </div>
          <button
            type="button"
            onClick={back}
            className="text-muted-foreground hover:text-foreground self-start text-sm"
          >
            ← Use a different email
          </button>
        </form>
      ) : (
        <div className="flex flex-col gap-8">
          <header className="flex flex-col gap-2">
            <h2 className="font-display text-3xl font-semibold tracking-[-0.03em]">
              Check your email
            </h2>
            <p className="text-muted-foreground">
              We sent a {CODE_LENGTH}-digit code to{' '}
              <span className="text-foreground font-medium">{step.email}</span>.
            </p>
          </header>
          <OTPInput
            autoFocus
            maxLength={CODE_LENGTH}
            aria-label="Verification code"
            value={code}
            onValueChange={(value) => {
              setCode(value)
              verify(value)
            }}
          >
            <OTPInputGroup className="w-full justify-between">
              {Array.from({ length: CODE_LENGTH }, (_, i) => (
                <OTPInputSlot
                  key={i}
                  index={i}
                  className="ring-input size-12 rounded-[14px] text-lg ring-1"
                />
              ))}
            </OTPInputGroup>
          </OTPInput>
          <div className="flex items-center justify-between text-sm">
            <button
              type="button"
              onClick={back}
              className="text-muted-foreground hover:text-foreground"
            >
              ← Change email
            </button>
            <button
              type="button"
              onClick={resend}
              disabled={resendIn > 0 || pending}
              className="text-muted-foreground hover:text-foreground disabled:opacity-50 tabular-nums"
            >
              {resendIn > 0 ? `Resend in ${resendIn}s` : 'Resend code'}
            </button>
          </div>
        </div>
      )}
      <p role="alert" aria-live="polite" className="text-foreground mt-4 min-h-5 text-sm">
        {fieldError ?? message}
      </p>
      <div id="clerk-captcha" />
    </AuthFrame>
  )
}
