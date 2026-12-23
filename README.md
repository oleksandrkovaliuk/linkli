# Linkli

**Close the tab. Linkli tells you when there's something new.** → [linkli.tech](https://linkli.tech)

Bookmarks never tell you when a page changes, and not every blog has a newsletter. Linkli keeps your links and watches the sites behind them, so new posts and changed pages come to you.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/updates-dark.webp">
  <img alt="Stick, a small black creature, sits on top of the updates page: "everything new, in one place"" src="docs/images/updates-light.webp">
</picture>

- **Follow a site.** New posts from blogs and feeds, and the exact lines that changed on any other page.
- **Get one email in the morning.** Only when there is something new.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/card-dark.webp">
  <img alt="Stick points at the browser extension saving an article: "⌥⇧S twice. saved."" src="docs/images/card-light.webp">
</picture>

- **Save from any page.** The browser extension keeps one tab, or the whole window.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/collections-dark.webp">
  <img alt="Stick holds up the collections page: "i&#39;ve got it, i&#39;ve got it…"" src="docs/images/collections-light.webp">
</picture>

- **Read it later.** Sort links into collections, or leave them in one list.

The one doing all the work is Stick.

## Run it locally

You need Node 24, pnpm, and free [Convex](https://convex.dev) and [Clerk](https://clerk.com) accounts.

```bash
pnpm install
cp apps/web/.env.example apps/web/.env.local
pnpm --filter @linkly/backend dev
pnpm --filter @linkly/web dev
```

The backend command creates your Convex deployment and keeps running, so start the website in a second terminal. Fill in `apps/web/.env.local` with your Convex URL and Clerk key. [`packages/backend/.env.example`](packages/backend/.env.example) lists what to set on Convex.

| Folder                                 | What                                 |
| -------------------------------------- | ------------------------------------ |
| [`apps/web`](apps/web)                 | The website: React, TanStack Router  |
| [`apps/extension`](apps/extension)     | The browser extension: WXT           |
| [`packages/backend`](packages/backend) | Database, crawler and emails: Convex |
| [`packages/ui`](packages/ui)           | Design system, and Stick             |
| [`packages/shared`](packages/shared)   | Code the apps and the backend share  |

## Contributing

Read [CONTRIBUTING.md](CONTRIBUTING.md). Agents start with [AGENTS.md](AGENTS.md).

## License

[MIT](LICENSE)
