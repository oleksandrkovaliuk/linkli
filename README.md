# Linkli

**Close the endless tabs. Stick tells you when there's something new.** → [linkli.tech](https://linkli.tech)

Save your tabs to Linkli and close them. Stick, who lives there, keeps an eye on the sites you follow and brings you their new posts and changed pages.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/updates-dark.webp">
  <img alt="Stick, a small black creature, sits on top of the updates page: “everything new, in one place”" src="docs/images/updates-light.webp">
</picture>

- **Stop checking the same sites.** Stick does it for you, and shows you the new posts or the exact lines that changed.
- **Keep your inbox quiet.** One email in the morning instead of one from every site. Nothing new, no email.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/card-dark.webp">
  <img alt="Stick points at the browser extension saving an article: “⌥⇧S twice. saved.”" src="docs/images/card-light.webp">
</picture>

- **Close the tabs you're afraid to lose.** Save one, or the whole window, and get your browser back.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/collections-dark.webp">
  <img alt="Stick holds up the folders page: “i've got it, i've got it…”" src="docs/images/collections-light.webp">
</picture>

- **Find that link again.** Everything for a trip, a project or an idea sits in one folder, not in ten chats.
- **Stop sending links one by one.** Give your friends, your team or your audience the whole collection at once.
- **Stop explaining everything to your AI agent.** Hand it a folder, and it starts with the sources and inspiration you already picked.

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
