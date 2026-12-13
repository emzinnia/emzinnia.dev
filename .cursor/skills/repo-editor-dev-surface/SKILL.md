---
name: repo-editor-dev-surface
description: Use when changing the dev-only editor or stored homepage block visibility.
---

# Homepage editor

Keep the production 404 guard in `src/routes/editor/+page.server.ts`. The editor is available at `/editor` during development.

The page and editor share `src/lib/stores/homepageBlocksStore.svelte.ts`. Preserve the `emzinnia:homepage-block-visibility` storage key and existing block IDs. Verify that toggles survive a reload and that hidden blocks leave no empty spaces on the homepage.
