---
name: repo-vitest-test-placement
description: Use when adding unit tests or choosing between Vitest and Playwright.
---

# Test placement

Place Vitest tests beside the code they exercise under `src/`, using `.test.ts` or `.spec.ts`. Vitest runs in Node and requires assertions. Run `npm run test:unit -- --run` for a single pass.

For rendered components, keyboard interactions and browser APIs, use Playwright in `e2e/` and run `npm run test:e2e`.
