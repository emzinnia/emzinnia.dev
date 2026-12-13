---
name: repo-playwright-e2e-workflow
description: Use when writing Playwright tests for routes and interactions.
---

# Browser tests

Run `npm run test:e2e`. Playwright reads the base URL and starts or reuses the development server configured in `playwright.config.ts`. Use relative paths in tests.

Keep tests in `e2e/`, use semantic locators, and verify user-visible outcomes with isolated browser state. The editor is only available in development.
