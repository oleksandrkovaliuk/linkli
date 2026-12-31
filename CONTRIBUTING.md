# Contributing to Linkli

These rules apply to people and AI agents alike. Merging to `main` deploys to production, so `main` only moves through pull requests.

## Making a change

1. Branch from `main`.
2. Make the change. Read the `AGENTS.md` of the package you touch, if it has one.
3. Run `pnpm gates`: formatting, lint, unused code, types and tests of the whole repo. Fix what fails, don't silence it.
4. Commit and open a pull request.

## Branches

```txt
[contributor]/[area]/[imperative-summary]
```

For example `kovaliuk/updates/group-first-posts`.

## Commits

```txt
[type](area): [imperative summary]
```

- `type` is one of `feat`, `fix`, `refactor`, `perf`, `test`, `docs`, `style`, `chore`, `revert`.
- `area` is the part of the product or repo: `updates`, `sources`, `folders`, `extension`, `emails`, `backend`, `ui`, `legal`, `ci`, `repo`.
- The summary is lower case and imperative, with no full stop. A body, when there is one, says why.
- One reason per commit. Keep renames, moves and formatting apart from changes in behaviour.

Examples:

- `feat(updates): show a new site's first posts as one row`
- `fix(extension): clear folder names after sign-out`
- `docs(repo): add contribution rules`

A git hook and CI check the title.

## Pull requests

- The title follows the commit rules. Pull requests are squash-merged, so the title becomes the commit on `main`.
- The body follows the [template](.github/pull_request_template.md): Summary, Verification, Deploy.
- One concern per pull request. Split it when it mixes concerns, or passes about 400 changed lines of hand-written code. Lockfiles, generated files and pure moves don't count.
- Add screenshots or a recording for UI changes, in light and dark.
- Merge when CI is green.

By contributing, you agree that your work is under the [MIT license](LICENSE).
