# emzinnia.dev

Personal site built with [SvelteKit](https://kit.svelte.dev/) and Svelte 5 (runes). This branch is a redesign in progress.

## Prerequisites

- Node.js (see `.nvmrc` if present, or use a current LTS)

## Setup

```bash
npm install
```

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

## AI / contributors

See [AGENTS.md](AGENTS.md) for tooling notes (e.g. Svelte MCP, conventions).
