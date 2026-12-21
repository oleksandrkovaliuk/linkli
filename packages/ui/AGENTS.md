# packages/ui/

The design system (`@linkly/ui`): shadcn-styled components on ui-sdk, the theme, and the helpers they need. Source-only `.ts`/`.tsx`/`.css`, no build: each app's bundler compiles it. Rules for the look: [docs/design-system.md](../../docs/design-system.md). ui-sdk usage: [`ui-sdk` skill](../../.agents/skills/ui-sdk/SKILL.md).

| Path                             | Import as                            | What                                                                                                                                                                      |
| -------------------------------- | ------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/web/<component>.tsx`        | `@linkly/ui/web/<component>`         | One DOM component (Button, Dialog, Select, Page, ...). No barrel: an app bundles only what it imports. `web` leaves room for another platform's set                       |
| `src/theme.css`                  | `@linkly/ui/theme.css`               | Tokens (`:root` light, `.dark`), `@theme inline`, the type scale, base rules; imports `utilities.css`                                                                     |
| `src/cn.ts`                      | `@linkly/ui/cn`                      | `cn` that knows the type scale                                                                                                                                            |
| `src/use-mobile.ts`              | `@linkly/ui/use-mobile`              | `useIsMobile` (below 768px)                                                                                                                                               |
| `src/web/emergency-alert.tsx`    | `@linkly/ui/web/emergency-alert`     | The emergency alert's design, used by the web preview, the Player and the Web Player. Inline styles only: the players have no Tailwind 4 and the Web Player runs React 18 |
| `src/satoshi.css`                | `@linkly/ui/satoshi.css`             | Satoshi 400 and 700 from the bundled `src/fonts/` TTFs, for the players (they must work offline)                                                                          |
| `src/password-manager-ignore.ts` | `@linkly/ui/password-manager-ignore` | Attributes that keep password managers off a field                                                                                                                        |
| `components.json`                |                                      | shadcn config; run `pnpm dlx shadcn@4.23.0 add <name>` from here                                                                                                          |

- An app imports `@linkly/ui/theme.css` after `tailwindcss`, `tw-animate-css` and `shadcn/tailwind.css`, and adds `@source` for this package's `src` (Tailwind does not scan outside the app). See `apps/web/src/index.css`.
- Files here import each other by relative path (`./button`, `../cn`) and never import an app (`linkly/import-boundaries`).
- React and React DOM are peers. Every other dependency is pinned to the version the web app uses, so pnpm links one copy of each (two copies of React, the router or sonner break context and toasts).
- `pnpm --filter @linkly/ui typecheck`, `pnpm --filter @linkly/ui test`. Web's `src/components/focus-outline.test.ts` also scans this package.
- A `src/web` wrapper part takes `React.ComponentProps<typeof Primitive>` and only merges `className`; every other prop passes through under the part's own name. It exports every part and `create*Controller` its ui-sdk module has (unstyled ones as plain re-exports), so apps never import `@ui-sdk/react/*` directly. Item text and icons are their own parts (`SelectItemText`, `ComboboxItemIcon`), not item props.
- ui-sdk stamps its own `data-slot` (`<component>-<part>`) on every part and ignores one passed in; only plain-element parts (`DialogHeader`, `Empty`) set `data-slot` themselves.
