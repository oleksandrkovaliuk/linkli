import { HandleSSOCallback } from '@clerk/react'
import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { AppFrame } from '@/shell/app-frame'
import { goHome } from '../lib/finish'

export const Route = createFileRoute('/sso-callback')({
  component: SsoCallbackPage,
})

function SsoCallbackPage() {
  const navigate = useNavigate()
  const toSignIn = () => void navigate({ to: '/sign-in/$', params: { _splat: '' } })
  return (
    <>
      <AppFrame path="/" />
      <HandleSSOCallback
        navigateToApp={goHome}
        navigateToSignIn={toSignIn}
        navigateToSignUp={toSignIn}
      />
    </>
  )
}
