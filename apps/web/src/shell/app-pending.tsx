import { useLocation } from '@tanstack/react-router'
import { AppFrame } from './app-frame'

export function AppPending() {
  const { pathname } = useLocation()
  return <AppFrame path={pathname.startsWith('/sign-in') ? '/' : pathname} />
}
