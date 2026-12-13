---
name: repo-api-route-patterns
description: Use when changing SvelteKit API handlers or the GitHub changelog.
---

# API routes

Keep private environment variables and GitHub requests in `src/lib/server/github.ts`. Share the response types through `src/lib/types/changelog.ts`.

The handler in `src/routes/api/github/changelog/+server.ts` fetches live data independently of the prerendered homepage. Cache public successes, return errors with `no-store`, and keep upstream diagnostics in server logs.
