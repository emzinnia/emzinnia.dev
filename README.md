# emzinnia.dev

<p align="center">
  <a href="https://www.emzinnia.dev/">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="docs/images/homepage-dark.webp" />
      <img src="docs/images/homepage-light.webp" alt="Emma’s homepage in a gilt frame, with her portrait, the redesign essay, and the Seattle skyline" />
    </picture>
  </a>
  <br />
  <em>Current Iteration of the Website</em>, Pixels&nbsp;on&nbsp;Canvas (1200&nbsp;×&nbsp;734)
</p>

Personal site built with [SvelteKit](https://svelte.dev/docs/kit) and Svelte 5.

## Setup

Use a current Node.js LTS release (22.17 or newer) and run the following commands.

```bash
npm ci
npm run dev
```

The changelog reads public commits from `emzinnia/emzinnia.dev` without credentials. To use a different public repository, set `GITHUB_REPOSITORY` to its current `owner/repo` name. Redirects and private repositories are unsupported. Remove any old `GITHUB_ACCESS_TOKEN` setting used only by this site.

For browser tests, install Chromium once with `npx playwright install chromium`. The tests reuse any server already on port 5174. If another project is using it, set `E2E_PORT` to a free port.

## Scripts

| Command                  | Description                                                   |
| ------------------------ | ------------------------------------------------------------- |
| `npm run dev`            | Start the Vite dev server                                     |
| `npm run build`          | Production build                                              |
| `npm run preview`        | Preview the production build                                  |
| `npm run readme:preview` | Build and frame the homepage in light and dark mode           |
| `npm run check`          | `svelte-check` + sync                                         |
| `npm run test`           | Unit tests (Vitest) and E2E (Playwright)                      |
| `npm run test:unit`      | Vitest only                                                   |
| `npm run test:e2e`       | Playwright only                                               |
| `npm run test:security`  | Build and check production security headers and script hashes |
| `npm run lint`           | Prettier + ESLint                                             |
| `npm run fonts`          | Rebuild display fonts and license file                        |

When a fixed heading or its font changes, update the text in `scripts/subset-fonts.mjs` and run `npm run fonts`. The full fonts are available for additional characters.

## README preview

On each branch push, [GitHub Actions](.github/workflows/readme-preview.yml) checks for visual changes. It commits updated images to the same branch only if the branch still points to the captured revision. The workflow needs permission to write repository contents.

To refresh the previews locally, install Chromium as described above and run `npm run readme:preview`. The script captures the first screen of the production build in both themes. The dimensions in the caption exclude the [gold frame](scripts/readme-frame.svg).

## Article previews and RSS

Define the article in `src/lib/articles.ts`. Pass the record to `ArticleHead` on its page. Use the public path, a stable publication timestamp, and a 1200 × 630 image in `static/social/` with descriptive alt text. Canonical and social URLs always use `https://www.emzinnia.dev`, including during local development.

The sharing footer is off by default. To show Share on X, Copy link and RSS on all articles, set `showArticleShareFooter` to `true` in `src/lib/articles.ts` and rebuild. Link previews and RSS discovery work either way. When adding an article, wrap its final `ArticleShare` in `{#if showArticleShareFooter}`.

Add the article to `publishedArticles` when it goes live. The site advertises [the RSS feed](https://www.emzinnia.dev/rss.xml) on every page. It lists summaries and images in reverse publication order and uses each canonical URL as the permanent item ID.

The social cards use each article's fonts and artwork. After changing a title or its art, update the corresponding HTML in `scripts/` and regenerate its checked-in JPEG with Chromium.

```bash
npx playwright screenshot --viewport-size=1200,630 scripts/redesigning-card.html static/social/redesigning-article.jpg
npx playwright screenshot --viewport-size=1200,630 scripts/fear-and-respect-card.html static/social/fear-and-respect.jpg
```

## Dependency maintenance

Keep `package-lock.json` and `bun.lock` in sync. Run `npm ci`, `npm audit`, and `bun audit` after dependency changes. Include development packages because the framework and build tools are installed there.

Two overrides currently keep the build on patched versions.

- `@sveltejs/kit` uses the project's version. The optional peer range in `@vercel/analytics` still targets Kit 1 and 2, so the layout uses the framework-independent API with `afterNavigate`.
- `tar` stays on 8.x until the Vercel adapter's `@mapbox/node-pre-gyp` dependency accepts a patched release.

## Browser security

SvelteKit generates the content security policy for HTML. Vercel sets site-wide response headers, including framing protection for prerendered pages. Local development and preview servers use the same header values.

Run `npm run test:security` after changing the inline theme script in `src/routes/+layout.svelte`. If its contents change, review the script and update `themeHash` in `vite.config.ts` with the hash reported by the check.

## Audio credits

Full pulls on the visitor counter play [Slot Machine Jackpot](https://soundeffectsfactory.com/sounds/sound_1758402750075_11j39gbns) by [Sound Effects Factory](https://soundeffectsfactory.com/). The clip was trimmed, faded and level-matched to the reels. See the creator’s [usage terms](https://soundeffectsfactory.com/terms).

## Contributing

See [AGENTS.md](AGENTS.md) for tooling notes (e.g. Svelte MCP, conventions).
