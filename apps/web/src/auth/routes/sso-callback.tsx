import { HandleSSOCallback } from '@clerk/react'
import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { signInLocation } from '@/lib/auth-gate'
import { AppFrame } from '@/shell/app-frame'
import { openAfterSignIn, keptReturnPath } from '../lib/finish'

export const Route = createFileRoute('/sso-callback')({
  component: SsoCallbackPage,
})

function SsoCallbackPage() {
  const navigate = useNavigate()
  const toSignIn = () => void navigate(signInLocation(keptReturnPath()))
  return (
    <>
      <AppFrame path="/" />
      <HandleSSOCallback
        navigateToApp={(params) => openAfterSignIn(keptReturnPath())(params)}
        navigateToSignIn={toSignIn}
        navigateToSignUp={toSignIn}
      />
    </>
  )
}
