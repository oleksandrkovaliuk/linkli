# Linkli

Only what the code can't tell you: rules and traps. Read [CONTRIBUTING.md](CONTRIBUTING.md) before you commit, name a branch or open a pull request.

## Rules

- `pnpm`, never npm. Node 24.
- Run `pnpm gates` before every commit. Never commit on a failure your change caused. No lint exceptions or disable comments: fix the cause.
- Commit, push or open a pull request only when the person asks. Never merge one: merging deploys to production, so a person decides.
- Check UI changes in a browser, in light and dark, and at phone width.
- This repo is public. No secrets, personal details, or code and text from private repos, in files, commits or pull requests.

## Git

Never, unless the person asks for exactly that:

- push to `main`, or force-push
- `git reset --hard`, `git clean -f`, `git checkout .`, `git restore .`
- `--no-verify`, or changes to the git config
- a bare `git stash`: worktrees share one stash
- switch branches in a folder another agent may be using. Add a worktree instead.

Update a pull request's branch with `git merge origin/main`, not a rebase.

## Names

The product is **Linkli** and the mascot is **Stick**. Packages are still called `@linkly/*`; leave them.

## Traps

- Merging deploys the website and the backend together, but open tabs and installed extensions keep calling the new backend with old code. Keep function arguments and schema changes backward compatible.
- Pull request previews share one test backend, and nothing updates it on its own. A preview can fail because that backend runs older code.
- The first check of a site keeps its posts together as one row (`BATCH_MIN` in `packages/backend/convex/lib/rows.ts`).
- `wxt prepare` writes the types and may never exit. CI runs it with a time limit.
- The extension's card runs inside other people's pages. Keep its shadow root closed, and keep sign-in data in the background script.
- The legal pages, `apps/web/privacy.html` and `terms.html`, are plain HTML outside the React app. Update them when what we store or send changes.
