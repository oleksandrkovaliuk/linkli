import { renderToStaticMarkup } from 'react-dom/server'
import {
  AuthCard,
  AuthLayout,
  LegalNote,
  OrDivider,
  SignInHeader,
} from './auth/components/auth-layout'
import { AppFrame } from './shell/app-frame'

/** Rendered into index.html by the static-shell plugin in vite.config.ts, never in the browser. */
export const renderAppShell = () => renderToStaticMarkup(<AppFrame />)

export const renderSignInShell = () =>
  renderToStaticMarkup(
    <AuthLayout>
      <AuthCard>
        <div className="flex flex-col gap-8">
          <SignInHeader />
          <div className="flex flex-col gap-3">
            <div className="bg-secondary h-11 rounded-full" />
            <div className="bg-secondary h-11 rounded-full" />
          </div>
          <OrDivider />
          <div className="bg-secondary h-11 rounded-full" />
          <LegalNote />
        </div>
        <div className="mt-4 min-h-5" />
      </AuthCard>
    </AuthLayout>,
  )
