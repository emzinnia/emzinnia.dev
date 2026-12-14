# emzinnia.dev security review

14 December 2026 · Baseline `3fd7c89` · Remediation through `f24f588`

## Executive summary

The local fixes cleared all dependency findings in both lockfiles. The public changelog now reads only public commits without credentials. The production build also restricts script execution and prevents other sites from framing the pages.

| Check                                    | Before | After |
| ---------------------------------------- | -----: | ----: |
| npm audit, all packages                  |     34 |     0 |
| npm audit, development packages omitted  |      8 |     0 |
| Bun audit, package names with advisories |     29 |     0 |

The original npm totals were 3 critical, 12 high, 16 moderate and 3 low. The rows overlap. They count affected packages, and reachability depends on how the site or its tooling uses each package. The review found no evidence of private commits being published. Deployment settings and historical production logs were outside the review.

## Critical dependency advisories · Fixed

All three critical findings involved developer or build tools. The site has no public build, test or archive processing endpoint.

| ID  | Package and locked versions                                                    | Potential impact in the affected workflow                                           | Evidence                 |
| --- | ------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------- | ------------------------ |
| 1   | [Vitest](https://github.com/advisories/GHSA-5xrq-8626-4rwp) 4.0.16 → 4.1.12    | A running Vitest UI server could allow file reads and code execution.               | `package-lock.json:5753` |
| 2   | [tar](https://github.com/advisories/GHSA-23hp-3jrh-7fpw) 7.5.13 → 8.1.8        | Processing an untrusted archive could exhaust a build worker's resources.           | `package-lock.json:5412` |
| 3   | [cross-spawn](https://github.com/advisories/GHSA-ghv9-86vm-4v8m) 7.0.6 → 7.1.2 | Unsafe arguments to a Windows batch process could cause unintended commands to run. | `package-lock.json:2841` |

The updated dependency tree replaces Commitizen with the commitlint prompt and retains `npm run commit`. It also moves ESLint to v10. Revisit the two overrides in `package.json:64–67` when the build dependency accepts patched tar versions and the analytics package declares SvelteKit 3 support.

## High · Fixed

### 4. Framework and build dependencies

SvelteKit 2.58.0 fell within the affected range of a [prerendering advisory](https://github.com/advisories/GHSA-27mw-82g8-phjj) involving untrusted cache headers. No page in the review passed user-controlled cache headers to the prerenderer. The [Vercel adapter](https://github.com/advisories/GHSA-jf9x-2fg2-hx4w) also had a route matching issue.

Both lockfiles now use SvelteKit 3.5.3, Svelte 5.61.0, Vite 8.4.3 and adapter-vercel 7.0.5. The migration requires Node 22.17 or later. See `package.json:31–53` and `vite.config.ts:29–33`. Analytics uses the framework-independent API with navigation events in `src/routes/+layout.svelte:17–32`.

### 5. Private repository data could enter a public cache

At baseline, `src/lib/server/github.ts:57–83` used a token for a configurable repository. The route returned cacheable public JSON in `src/routes/api/github/changelog/+server.ts:6–16`. If the repository were private and the token had access, visitors could see commit subjects, dates and identifiers. This was a conditional risk. The current default repository is public.

The server now uses [GitHub's public commits endpoint](https://docs.github.com/en/rest/commits/commits#list-commits) without credentials. It checks the repository name and commit fields, builds links on GitHub, rejects redirects and stops requests after five seconds. It omits upstream error bodies from logs. Failures return generic, non-cacheable JSON. See `src/lib/server/github.ts:17–93` and `src/routes/api/github/changelog/+server.ts:5–17`.

The server shares requests for 90 seconds per running instance and allows shared caches to retain successful results for five minutes. Separate instances can still share an [anonymous GitHub rate limit](https://docs.github.com/en/rest/using-the-rest-api/rate-limits-for-the-rest-api). During a failure, the page displays a temporary unavailability message.

## Defense in depth · Added

### 6. Browser policies

The production build permits same-origin scripts and authorizes inline scripts by hash or nonce. It blocks inline event handlers, object embeds and form submissions. Inline style attributes remain enabled for dynamic drawing and sticker positions. External images are restricted to the existing sprite and badge paths. See `vite.config.ts:10–18,33–54`.

Prerendered HTML carries its policy in a meta tag, which [cannot enforce frame-ancestors](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Content-Security-Policy/frame-ancestors). The [Vercel header rules](https://vercel.com/docs/project-configuration/vercel-json#headers) in `vercel.json:3–13` set `X-Frame-Options: DENY` across routes. They also disable MIME sniffing, limit referrers to the same origin and disable camera, microphone and geolocation access.

### 7. Test credentials

The old ignore rules explicitly allowed `.env.test` files into Git. No such file was tracked. The rules in `.gitignore:23–26` now ignore test environments at any depth and keep `.env.example` trackable.

## Verification and release

- Clean npm and frozen Bun installs passed type checks, 18 unit tests and production builds. Lint and all 9 Playwright tests passed. npm verified 381 registry signatures and 130 attestations.
- `npm run test:security` checked both prerendered pages, the production editor 404 and a static asset. The check verifies the inline script hashes or nonces in the generated HTML. See `scripts/check-security.mjs:6–57` and `src/routes/editor/+page.server.ts:5–7`.
- Chromium, Firefox and WebKit rendered desktop and mobile previews with 24 public commits and no observed policy violations. Theme persistence and article navigation worked. Analytics checks used local stand-ins for the hosted scripts.
- A pattern scan of 121 public build files found no matching credential patterns, private environment names or source maps. Pattern checks and registry audits cannot rule out unknown issues.
- After deployment, verify the response headers on both pages and the editor 404, then check the changelog and analytics on the hosted site. If the old `GITHUB_ACCESS_TOKEN` was dedicated to this application, remove it from the project environment and revoke it at GitHub. Confirm any `GITHUB_REPOSITORY` override uses the current public name because redirects are rejected.
