type Navigate = (params: {
  session: { currentTask?: unknown } | null
  decorateUrl: (url: string) => string
}) => void | Promise<unknown>

/** Clerk's cookie can lag behind a fresh sign-in; this tells index.html to paint the app all the same. */
export function expectApp() {
  sessionStorage.setItem('linkly-entering', '1')
}

export const goHome: Navigate = ({ decorateUrl }) => {
  expectApp()
  window.location.href = decorateUrl('/')
}
