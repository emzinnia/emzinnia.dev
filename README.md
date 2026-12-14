# emzinnia.dev

Personal site built with [SvelteKit](https://svelte.dev/docs/kit) and Svelte 5.

## Setup

Use a current Node.js LTS release and run the following commands.

```bash
npm ci
npm run dev
```

The changelog reads public commits from `emzinnia/emzinnia.dev` without credentials. To use a different public repository, set `GITHUB_REPOSITORY` to its current `owner/repo` name. Redirects and private repositories are unsupported. Remove any old `GITHUB_ACCESS_TOKEN` setting used only by this site.

For browser tests, install Chromium once with `npx playwright install chromium`.

## Scripts

| Command             | Description                              |
| ------------------- | ---------------------------------------- |
| `npm run dev`       | Start the Vite dev server                |
| `npm run build`     | Production build                         |
| `npm run preview`   | Preview the production build             |
| `npm run check`     | `svelte-check` + sync                    |
| `npm run test`      | Unit tests (Vitest) and E2E (Playwright) |
| `npm run test:unit` | Vitest only                              |
| `npm run test:e2e`  | Playwright only                          |
| `npm run lint`      | Prettier + ESLint                        |
| `npm run fonts`     | Rebuild display fonts and license file   |

When a fixed heading or its font changes, update the text in `scripts/subset-fonts.mjs` and run `npm run fonts`. The full fonts are available for additional characters.

## Contributing

See [AGENTS.md](AGENTS.md) for tooling notes (e.g. Svelte MCP, conventions).
