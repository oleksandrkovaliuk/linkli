import { HandleSSOCallback } from '@clerk/react'
import { Spinner } from '@linkly/ui/web/spinner'
import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { goHome } from '../lib/finish'

export const Route = createFileRoute('/sso-callback')({
  component: SsoCallbackPage,
})

function SsoCallbackPage() {
  const navigate = useNavigate()
  const toSignIn = () => void navigate({ to: '/sign-in/$', params: { _splat: '' } })
  return (
    <main className="bg-canvas grid min-h-dvh place-items-center">
      <Spinner className="text-muted-foreground size-5" />
      <HandleSSOCallback
        navigateToApp={goHome}
        navigateToSignIn={toSignIn}
        navigateToSignUp={toSignIn}
      />
    </main>
  )
}
