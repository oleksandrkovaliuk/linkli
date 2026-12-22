import { useNavigate } from '@tanstack/react-router'
import { useHotkeys } from '@/lib/hotkeys'
import { useUndo } from '@/lib/undo'
import { toggleTheme } from '@/lib/theme'
import { useShell } from './shell-context'

export function GlobalHotkeys() {
  const navigate = useNavigate()
  const shell = useShell()
  const undo = useUndo()
  useHotkeys({
    'mod+z': () => undo.mutate({}),
    'mod+k': () => shell.open('command'),
    '/': () => shell.open('command'),
    '?': () => shell.open('shortcuts'),
    c: () => shell.open('add-source'),
    'g u': () => void navigate({ to: '/' }),
    'g l': () => void navigate({ to: '/later' }),
    'g c': () => void navigate({ to: '/collections' }),
    'g s': () => void navigate({ to: '/sources' }),
    'mod+shift+l': toggleTheme,
  })
  return null
}
