import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@linkly/ui/web/dialog'
import { Kbd } from '@linkly/ui/web/kbd'
import { useShell } from './shell-context'

type Row = readonly [label: string, keys: string]

const SECTIONS: ReadonlyArray<{ title: string; rows: ReadonlyArray<Row> }> = [
  {
    title: 'Rows',
    rows: [
      ['Next / previous', 'J K'],
      ['Open', '↵'],
      ['Mark read', 'E'],
      ['Mark all read', '⇧ A'],
      ['Read later', 'S'],
      ['Snooze or move', 'B'],
      ['Remove', '#'],
      ['Select', 'X'],
      ['Clear selection', 'Esc'],
    ],
  },
  {
    title: 'Go to',
    rows: [
      ['Updates', 'G U'],
      ['Read later', 'G L'],
      ['Collections', 'G C'],
      ['Sources', 'G S'],
    ],
  },
  {
    title: 'App',
    rows: [
      ['Search and jump', '⌘ K'],
      ['Search', '/'],
      ['Follow a site', 'C'],
      ['Toggle theme', '⌘ ⇧ L'],
      ['Shortcuts', '⇧ ?'],
    ],
  },
]

export function ShortcutsDialog() {
  const shell = useShell()
  return (
    <Dialog open={shell.panel === 'shortcuts'} onOpenChange={(open) => !open && shell.close()}>
      <DialogContent instant className="sm:max-w-[560px]">
        <DialogHeader>
          <DialogTitle>Keyboard shortcuts</DialogTitle>
        </DialogHeader>
        <div className="grid gap-x-10 gap-y-6 sm:grid-cols-2">
          {SECTIONS.map((section, index) => (
            <section
              key={section.title}
              aria-labelledby={`keys-${index}`}
              className={index === 0 ? 'sm:row-span-2' : undefined}
            >
              <h3
                id={`keys-${index}`}
                className="text-faint mb-1.5 text-[11px] font-medium tracking-[0.06em] uppercase"
              >
                {section.title}
              </h3>
              <dl className="grid">
                {section.rows.map(([label, keys]) => (
                  <div key={label} className="flex h-9 items-center justify-between gap-4">
                    <dt className="text-sm">{label}</dt>
                    <dd className="flex gap-1">
                      {keys.split(' ').map((key) => (
                        <Kbd key={key} className="text-xs">
                          {key}
                        </Kbd>
                      ))}
                    </dd>
                  </div>
                ))}
              </dl>
            </section>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  )
}
