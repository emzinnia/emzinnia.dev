---
name: repo-homepage-grid-registry
description: Use when adding, removing or reordering homepage blocks.
---

# Homepage grid

- Set reading order and stable IDs in `src/lib/registry/homepage.ts`.
- Keep block kinds in `src/lib/types/homepage.ts` and editor labels in `src/lib/registry/homepageBlockMeta.ts` in sync.
- Check rendering and grid spans in `src/routes/+page.svelte`. Deferred blocks load through `src/lib/components/blocks/DeferredHomepageBlock.svelte`.
- Verify the layout on mobile, desktop and with blocks hidden through `/editor`.
