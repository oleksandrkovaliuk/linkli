type Navigate = (params: {
  session: { currentTask?: unknown } | null
  decorateUrl: (url: string) => string
}) => void | Promise<unknown>

/** Clerk's cookie can lag behind a fresh sign-in; this tells index.html to paint the app all the same. */
export function expectApp() {
  sessionStorage.setItem('linkly-entering', '1')
}

/** What to do once signed in: open the page they were after, or Updates. */
export const openAfterSignIn =
  (returnTo = '/'): Navigate =>
  ({ decorateUrl }) => {
    expectApp()
    window.location.href = decorateUrl(returnTo)
  }

const RETURN_KEY = 'linkly-return-to'

/** For the trip to Google, which comes back without it. */
export function keepReturnPath(returnTo: string | undefined) {
  if (returnTo) sessionStorage.setItem(RETURN_KEY, returnTo)
  else sessionStorage.removeItem(RETURN_KEY)
}

export const keptReturnPath = () => sessionStorage.getItem(RETURN_KEY) ?? undefined
