# CLAUDE.md

Guidance for Claude Code when working in this repository.

## What this is

A platform where jewellers upload a CAD file (GLB/GLTF/STL/OBJ/3DM) and get a protected, realistic 360° viewer shared by link, QR code or WhatsApp. Brand name: **GemOrbi**, a product of LKR Code Orbit (set via `BRAND_NAME` / `NEXT_PUBLIC_BRAND_NAME` / `VITE_BRAND_NAME`; it was called Facetra before, and the hosting names `facetra-api`, `facetra3djewel`, `facetra-viewer` and the localStorage key `facetra-theme` keep that name on purpose). `MASTER_PLAN.md` is the product and architecture spec. Code comments cite it as `MASTER_PLAN §N`, so read the cited section before changing that code. The repo covers Phase 0 and Phase 1 (MVP). `apps/mobile` is only a placeholder.

## Commands

**pnpm only** (pinned `pnpm@10`, Node 22 per `.nvmrc`). Never run `npm install`: it creates a `package-lock.json` that conflicts with `pnpm-lock.yaml`.

```bash
pnpm install                # native builds allowed for argon2, esbuild, sharp, msgpackr-extract
pnpm dev                    # api :4000 + worker + web :3000 + viewer :5173, in parallel
pnpm dev:api | dev:worker | dev:web | dev:viewer
pnpm typecheck              # tsc in every package. This is the main correctness check
pnpm build                  # tsup (api, worker), next build (web), vite build (viewer)
pnpm db:check               # test MONGODB_URI from .env
pnpm seed [email] [free|pro|business]   # seed plans; optionally set a business's plan
pnpm make-admin <email> [--remove]      # grant/revoke platform admin (/admin console)
pnpm sample                 # writes samples/ring.stl + ring.obj (gitignored)
pnpm showcase | leaf-ring | flora-ring  # more detailed generated demo pieces
pnpm --filter @j3d/worker process-file <in> <out.glb>   # run the pipeline on one file, no DB/queue
```

**There is no test suite.** CI (`.github/workflows/ci.yml`) runs `typecheck`, then `build`, then a pipeline smoke test (`pnpm sample` followed by `process-file` on `samples/ring.stl`). Run the same before calling a change done. For UI or viewer changes, also run the app (see below).

## Local runtime requirements

- **MongoDB**: any URI works. Atlas is the documented default; a local `mongodb://127.0.0.1:27017/jewel3d` is fine for dev.
- **Redis** on `REDIS_URL` (BullMQ). Without it the API can't queue jobs and the worker won't start.
- **`.env` at the repo root**, copied from `.env.example`. `MASTER_KEY`, `SESSION_SECRET` and `VIEWER_TOKEN_SECRET` must each be 32 random bytes in base64 (`openssl rand -base64 32`). Startup fails with a clear message if any is missing or wrong.
- Optional: `SMTP_*` (otherwise emails and OTP codes are printed to the API console), `GOOGLE_CLIENT_ID`, `CLAMAV_HOST` (otherwise uploads aren't virus-scanned and a warning is logged).
- Viewer dev demo without API or DB: `http://localhost:5173/demo?demo` (or `?demo=flora`, plus `&metal=rg&stone=sap`).

## Architecture

```
apps/web (Next.js 16, :3000) ──cookie──► apps/api (Fastify 5, :4000) ──► MongoDB (Mongoose 9)
apps/viewer (Vite+R3F, :5173) ─────────► apps/api /v/* (public)        ──► Redis/BullMQ ──► apps/worker
                                                                        └─► encrypted files in STORAGE_DIR
```

| Path | Role |
|---|---|
| `apps/api` | Fastify. `src/app.ts` registers plugins and routes. Routes are split by area in `src/routes/` (auth, account, uploads, designs, viewer, admin); helpers live in `src/lib/`. |
| `apps/worker` | BullMQ consumer on queue `process-design`. `pipeline.ts`: parse, then fix units to mm and centre, then split into connected components and group identical stones, then classify metal vs stone (name regex + shape), then randomise mesh names, watermark and Draco-compress. `index.ts` stores the result encrypted. Concurrency 1. |
| `apps/web` | Next.js App Router, all client components. Marketing pages, `/login`, `/register`, `/dashboard/*` (designs, upload, studio editor at `designs/[id]`, analytics, settings), `/admin/*`, and legal pages rendered from `docs/*.md`. |
| `apps/viewer` | Public buyer viewer at `/<linkId>`. `fetcher.worker.ts` gets a token, downloads the encrypted chunks and decrypts them in memory. Production builds obfuscate the app code. |
| `packages/server-core` | `config.ts` (zod-validated env), Mongoose `models.ts`, `storage.ts` (envelope-encrypted files), queue name and Redis options. |
| `packages/shared` | Material presets (stable IDs stored in the DB), `DesignSettings` and `ViewerConfig` types and zod schemas, constants, `DEFAULT_PLANS`. |
| `packages/crypto` | AES-256-GCM. `./node` and `./browser` share one wire format: `iv(12) \| ciphertext \| tag(16)`. |
| `packages/materials` | Shared R3F `JewelleryStage` (metal, diamond refraction, env maps, quality modes) used by both the web studio and the viewer. |
| `packages/ui` | Logo, swatches, `theme.css`. |
| `infra/` | Docker Compose (production), nginx, server setup, backup script. One multi-stage `Dockerfile` with `--target api\|worker\|web\|viewer`. |

Workspace packages are consumed **as TypeScript source** (`exports` point at `src/*.ts`). They have no build step. Next.js handles them through `transpilePackages`; tsx, tsup and Vite bundle them directly.

### Request and data flow

1. **Upload**: `POST /uploads`, then `PUT /uploads/:id/chunk?index=n` (4 MB chunks), then `POST /uploads/:id/complete`. On complete, the API sniffs magic bytes (`lib/sniff.ts`), runs the ClamAV scan, stores the original encrypted, creates a `Design` with status `processing`, and enqueues `{ designId }`.
2. **Worker** sets the status to `draft` and fills `design.parts` (`meshKey`, original `label`, `partType`), or to `failed` with a user-facing `error`. Throwing a `UserError` marks the design failed without a retry. Any other error is retried by BullMQ.
3. **Studio** (web) edits parts, materials, settings and price through `PATCH /designs/:id`. `POST /designs/:id/publish` creates a `ShareLink`.
4. **Viewer**: `GET /v/:linkId/config` returns a compiled, minimal `ViewerConfig` (`lib/compile.ts`). `POST /v/:linkId/token` returns a ~60 s HMAC token and a per-session AES key. `GET /v/:linkId/chunk/:n` returns 256 KB chunks re-encrypted with that key.

## Invariants: don't break these

- **The public viewer API leaks nothing.** `ViewerConfig` uses short keys on purpose and must never include owner, plan, phone, internal IDs or the original part labels. The WhatsApp number is reached only through the `/e/:linkId` redirect. Any new public field goes through `compileViewerConfig`.
- **Origin checks are the CSRF and domain lock.** Cookie-authenticated `POST/PUT/PATCH/DELETE` requests must send `Origin: APP_ORIGIN` (enforced in `lib/auth.ts:requireAuth`). The token and chunk endpoints require `Origin: VIEWER_ORIGIN`. If you change ports or origins, update `.env` in step. When testing with curl, send the matching `Origin` header.
- **Files are never stored or served in plain form.** Use `storeFile`, `loadFile` and `deleteFile` from server-core. Each file has its own key, wrapped with `MASTER_KEY` using the file id as AAD. Losing `MASTER_KEY` means losing every file.
- **Mesh names are random** (`meshKey`) in the viewer GLB. Original names are kept only in `parts[].label`, which only the editor sees.
- **Material and stone IDs** (`yg`, `rg`, `dia`, …) in `packages/shared/src/materials.ts` are stored in the DB and sent to viewers. Add new IDs; don't rename existing ones.
- **Plans**: `seedPlans()` runs on API start and only inserts missing plans (`$setOnInsert`). Editing `DEFAULT_PLANS` does not change existing DB rows. `getPlan` caches plans in memory.
- **Admin support access ("Log in as")**: `POST /admin/users/:id/impersonate` swaps the admin's session for a 2-hour session as that user (`sessions.impersonatorId`); `POST /auth/impersonate/stop` swaps back. Never for another admin; account deletion is blocked; both are audited; these sessions don't count as the user's last login. Passwords are Argon2 hashes and are never shown.
- **Suspended businesses** are read-only (enforced in `requireAuth`), and their links return 404.
- Mobile clients send `X-Client: mobile` to `/auth/*` to receive a bearer token instead of relying on the cookie.

## Conventions

- TypeScript strict, ESM (`"type": "module"`), `moduleResolution: Bundler`. Validate request bodies with zod `.parse(req.body)`. `ZodError` becomes a 400 with the first issue's message, through the global error handler. Errors returned to users are short, plain-English sentences.
- Record important actions with `audit(req, 'area.action', target, meta)`.
- Env: **one root `.env`** for everything. server-core walks up to `pnpm-workspace.yaml`, Next uses `loadEnvConfig('../..')`, Vite uses `envDir: '../../'`. Frontend values must be prefixed `NEXT_PUBLIC_` or `VITE_` and are baked in at build time (the Docker build args).
- Path alias `@/` in `apps/web` points to the app root.
- **Styling (web)**: Tailwind CSS v4 (CSS-first, `app/globals.css` + `postcss.config.mjs`) on top of the legacy CSS, with **Motion** (`motion/react`) for component animation and **GSAP + ScrollTrigger** (`components/motion/gsap.ts`) for scroll storytelling. Brand direction and section plan: `DESIGN_PLAN.md`.
  - Tokens live in `packages/ui/src/theme.css` (shared with the viewer); `@theme inline` maps them to utilities (`bg-surface`, `text-ink`, `text-gold`, `border-line`…). Use the variables/utilities, don't hard-code new colours.
  - Two schemes ("Maison & Vitrine", `styles/scheme.css`): `.theme-light` (ivory) for marketing/auth/legal, `.theme-dark` (onyx) for the app, studio, admin and dark sections inside light pages. Both re-declare the same variables, so legacy classes and utilities follow.
  - Tailwind's preflight is **not** loaded: `styles/base.css` is the reset. Legacy CSS sits in the `base`/`components` layers so utilities always win. Don't reintroduce class names that clash with utilities (`.container`→`.wrap`, `.btn.block`→`.btn.full`, chart `.grid`→`.chart-grid`). On light pages, `img` gets `height:auto` and bare `<button>` is unstyled.
  - **App theme (dashboard, studio, admin)**: light/dark/auto. `components/theme.ts` holds the preference in localStorage `facetra-theme`, and `THEME_SCRIPT` (inlined in `app/layout.tsx` `<head>`) sets `<html data-app-theme>` before paint. `scheme.css` maps `[data-app-theme='light']` to the ivory tokens; dark is the `:root` default. Marketing pages are unaffected because they wrap themselves in `.theme-light`/`.theme-dark`. App CSS must use tokens (`--surface`, `--hover`, `--glass`, `--pop`, `--field`, `--card-shadow`, `--chart-1..3`…), never fixed dark colours. Chart series colours go through `style` so `var()` works. `@j3d/ui/theme.css` is imported in `globals.css` inside `layer(base)` so the scheme overrides win.
  - App UI kit: `AppShell` (props `nav` with `group`/`tab`/`main`, `action`, `links`, `variant="studio"|"admin"`; phones get a bottom tab bar for `tab` items), `Segmented` (gliding-pill filter/radio group), `Select` (themed dropdown, `variant="pill"` for filter bars, `"field"` in forms; options can carry `hint`, `icon`, `dot`; the list is portalled to `<body>`), `ThemeToggle`/`ThemePicker`. Don't use native `<select>` in the app. Motion: shared `layoutId` pills, ease `[0.22,1,0.36,1]`, 0.3–0.6s.
  - Public pages use `MarketingPage` (`components/SiteChrome.tsx`); sections live in `components/site/` (home sections in `components/site/home/`, shared copy in `content.ts`, diamond cuts in `gems.ts`). Copy must stay true to what ships (mark unbuilt plan features "coming soon").
  - Type: **Newsreader** (display, `--serif`; headings use `--serif-weight` 350 via base `h1–h3` or the `font-display` utility, never `font-normal`) + **Jost** (text/UI, `--sans`), self-hosted via `@fontsource-variable` in `packages/ui/src/theme.css` (shared with the viewer). Logo: `packages/ui/src/Logo.tsx`, a brilliant-cut gem circled by an orbit ring with a small light (`LogoMark`, `variant="favicon"` for the bolder icon geometry) + serif wordmark "Gem*Orbi*" (camel-case names split, second word in gold italic). `app/icon.svg`, `app/apple-icon.png`, `public/icon-*.png` and `app/opengraph-image.jpg` / `twitter-image.jpg` are rendered from the same geometry; regenerate them if the mark changes.
  - Scroll: `MarketingPage` mounts Lenis (`components/motion/SmoothScroll.tsx`, driven by the GSAP ticker). Scripted scrolls go through `scrollToTarget()`/`getLenis()`; the mobile menu stops/starts Lenis itself. Sections sit in `<Scene enter exit>` (`components/motion/Scene.tsx`; each section picks its own enter/exit variant): `panel` animates only clip-path (safe around sticky/pins), the default transforms, so never wrap a GSAP pin (CutsGallery) in it. Links to home sections (`/#pricing`…) are handled by `components/motion/PageTransition.tsx` (one capture-phase click listener): a glide on `/`, otherwise a curtain, page change and slow glide (section id passed via sessionStorage). Plain `<Link href="/#id">` is enough; don't add per-link scroll handlers.
  - Animations must respect reduced motion (`MotionProvider` sets `reducedMotion="user"`; GSAP code checks `prefersReducedMotion()`), and client state must render identically on the server (no hydration mismatches).
  - Images: diamond cuts in `public/gems/<cut>.webp` (512px) and `<cut>-sm.webp` (192px), scenes in `public/scenes/`.
  - Every page must work from 320px wide with no horizontal scroll. New markup uses Tailwind breakpoints (`sm` 640, `md` 768, `lg` 1024, plus `min-[1100px]` for the header); legacy CSS uses 420/520/600/760/860/900/960/1020/1100px.
- **SEO / GEO** (`apps/web/lib/seo.ts`): canonical origin `SITE_URL` = `NEXT_PUBLIC_SITE_URL`, else Vercel's production domain. Every public page sets `metadata = pageMeta(path, title, description)` (own canonical + Open Graph); client-component pages get it from a small `layout.tsx`. Site-wide JSON-LD (Organization, WebSite, SoftwareApplication) is in the root layout, FAQPage on the home page (from `FAQS`, so it always matches the visible FAQ). `app/robots.ts`, `app/sitemap.ts` (`PUBLIC_PAGES`), `app/manifest.ts`, and `app/llms.txt/route.ts` (summary for AI assistants, built from site copy). Dashboard/admin are disallowed in robots and sent `X-Robots-Tag: noindex`. Keep all of it as true as the site copy.
- **Next.js 16**: read `apps/web/AGENTS.md`. APIs differ from older versions; check `node_modules/next/dist/docs/` before writing Next-specific code. `next dev` may re-add that file's managed block; that's expected.
- `predev` and `prebuild` copy the three.js Draco decoder into `apps/{web,viewer}/public/draco` (gitignored).
- **Development hosting** (`docs/DEPLOY_DEV.md`): web + viewer on Vercel, API + worker in one free Render service (`render.yaml`, `infra/render/Dockerfile`, `infra/render/start.mjs` runs both processes), MongoDB Atlas. Because `vercel.app` is a public suffix, the dashboard calls `/api/*` on its own domain and `next.config.ts` rewrites it to `API_PROXY_TARGET` (set `NEXT_PUBLIC_API_ORIGIN=/api`); unset locally. Upload chunks are 4 MB to stay under proxy body limits. Render's free disk is wiped on restart.
- Generated or local folders that stay out of git: `storage/`, `samples/`, `.env`, `dist`, `.next`.
