import { renderToStaticMarkup } from 'react-dom/server'
import {
  AuthCard,
  AuthLayout,
  LegalNote,
  OrDivider,
  SignInHeader,
} from './auth/components/auth-layout'
import { Placeholder, SkeletonTheme } from './components/loading'
import { AppFrame } from './shell/app-frame'

/** Rendered into index.html by the static-shell plugin in vite.config.ts, never in the browser. */
export const renderAppShell = () =>
  renderToStaticMarkup(
    <SkeletonTheme>
      <AppFrame />
    </SkeletonTheme>,
  )

export const renderSignInShell = () =>
  renderToStaticMarkup(
    <SkeletonTheme>
      <AuthLayout>
        <AuthCard>
          <div className="flex flex-col gap-8">
            <SignInHeader />
            <Placeholder>
              <div className="flex flex-col gap-3">
                <div skullet-block="" className="h-11 rounded-full" />
                <div skullet-block="" className="h-11 rounded-full" />
              </div>
            </Placeholder>
            <OrDivider />
            <Placeholder>
              <div skullet-block="" className="h-11 rounded-full" />
            </Placeholder>
            <LegalNote />
          </div>
          <div className="mt-4 min-h-5" />
        </AuthCard>
      </AuthLayout>
    </SkeletonTheme>,
  )
