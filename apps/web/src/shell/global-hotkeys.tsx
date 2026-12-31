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
    c: () => void shell.addSource.open(),
    'g u': () => void navigate({ to: '/' }),
    'g l': () => void navigate({ to: '/later' }),
    'g f': () => void navigate({ to: '/folders' }),
    'g s': () => void navigate({ to: '/following' }),
    'mod+shift+l': toggleTheme,
  })
  return null
}
