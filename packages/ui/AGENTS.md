# packages/ui/

The design system (`@linkly/ui`): components on ui-sdk, the theme, and Stick. Source only, no build: each app's bundler compiles it.

- An app imports `@linkly/ui/theme.css` after `tailwindcss`, `tw-animate-css` and `shadcn/tailwind.css`, and adds `@source` for this package's `src`, because Tailwind does not scan outside the app. See `apps/web/src/index.css`.
- Files here import each other by relative path (`./button`, `../cn`) and never import an app.
- No barrel file: an app bundles only the components it imports.
- React and React DOM are peers. Two copies of React break context and toasts.
- A wrapper takes the props of its primitive and only merges `className`. ui-sdk sets its own `data-slot` on every part and ignores one passed in.
