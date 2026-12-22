# GemOrbi – 3D Jewellery Platform (by LKR Code Orbit)

Jewellers upload a CAD file and get a realistic, protected **360° 3D view** of the piece, with real-looking gold and sparkling diamonds. They share it with buyers as a link, a QR code or a WhatsApp message. Buyers need no app and no login.

The full product and technical plan is in **[MASTER_PLAN.md](MASTER_PLAN.md)**. This repository contains **Phase 0 + Phase 1 (MVP)**.

## Features

- **Upload**: `.glb`, `.gltf`, `.stl`, `.obj`, `.3dm` (with render meshes). Uploads are chunked and resumable, file types are checked by content, and files are virus-scanned with ClamAV.
- **Automatic processing**: converts to millimetres, centres the model, splits it into parts, groups identical stones, guesses metal vs stone, and Draco-compresses the result.
- **Design studio**: confirm metal and stone parts, lock colours for two-tone pieces, choose which metals and stones buyers can pick, and set the price and auto-rotate.
- **Public 360° viewer**: drag, zoom and auto-spin, with metal and stone colour switching, a WhatsApp enquiry button, a price, and a "View on phone" QR code.
- **Sharing**: share links, a QR code as PNG, and a print-ready A6 QR display card as PDF.
- **Design protection**: original files are encrypted at rest. The viewer model is streamed in encrypted chunks with short-lived keys and decrypted only in memory. Mesh names are randomised, each account gets an invisible watermark, and the viewer code is obfuscated.
- **Accounts**: email and password, email one-time codes, and Google Sign-In; plans (Free, Pro, Business); account deletion.
- **Analytics**: views and enquiries per design.
- **Admin console** (`/admin`): businesses, users, designs, takedowns, suspensions and the audit log.

## Tech stack

| Layer | Tech |
|---|---|
| API | Node 22, Fastify 5, Mongoose 9 (MongoDB), zod, argon2 |
| Jobs | Redis + BullMQ |
| 3D processing | gltf-transform, Draco, meshoptimizer, rhino3dm |
| Dashboard | Next.js 16, React 19 |
| Viewer | Vite 7, React Three Fiber, three.js, postprocessing |
| Crypto | AES-256-GCM (Node crypto + WebCrypto) |
| Deploy | Docker Compose, nginx, Let's Encrypt |

## Repository layout

```
apps/
  api/        Fastify API: auth, uploads, designs, QR, analytics, admin, public viewer API
  worker/     BullMQ worker: the CAD → viewer GLB pipeline
  web/        Next.js: marketing site, legal pages, dashboard, design studio, admin console
  viewer/     Vite: the public 360° viewer at v.<domain>/<linkId>
  mobile/     Placeholder for the Phase 2 Android app
packages/
  server-core/  Env config, Mongoose models, encrypted file storage, queue settings
  shared/       Material presets, types, zod schemas, plan defaults
  crypto/       AES-256-GCM helpers for Node and the browser
  materials/    Shared 3D stage: metal and diamond rendering, lighting, quality modes
  ui/           Logo, colour swatches, theme
infra/        docker-compose.yml, nginx, server setup script, encrypted backups
scripts/      Sample model generators, Draco decoder copy
docs/         Privacy policy, terms, CAD export guide, account deletion (rendered by the web app)
```

## Run locally

### 1. Prerequisites

- **Node 22**: run `nvm use` in the repo root.
- **pnpm 10**: run `corepack enable`, or `npm i -g pnpm@10`. Use pnpm only; `npm install` breaks the workspace.
- **MongoDB**: either a local server or a free Atlas cluster.
  - Local on macOS: `brew tap mongodb/brew && brew install mongodb-community && brew services start mongodb-community`
- **Redis**:
  - macOS: `brew install redis && brew services start redis`
  - or Docker: `docker run -d --name redis -p 6379:6379 redis:7-alpine`

### 2. Configure

```bash
cp .env.example .env
```

Then edit `.env`:

| Variable | Value for local dev |
|---|---|
| `MONGODB_URI` | `mongodb://127.0.0.1:27017/jewel3d` (local) or your Atlas connection string |
| `MASTER_KEY`, `SESSION_SECRET`, `VIEWER_TOKEN_SECRET` | A different value for each, from `openssl rand -base64 32` |

Leave everything else as it is. Without SMTP settings, emails and login codes are printed in the API console. Without `CLAMAV_HOST`, virus scanning is skipped with a warning. Set `NEXT_PUBLIC_SUPPORT_EMAIL` and `NEXT_PUBLIC_SUPPORT_WHATSAPP` (digits with country code) to show your contact details on the Contact page and in the footer.

Generate the three secrets in one go:

```bash
for k in MASTER_KEY SESSION_SECRET VIEWER_TOKEN_SECRET; do
  sed -i '' "s#^$k=.*#$k=$(openssl rand -base64 32)#" .env   # on Linux use: sed -i
done
```

### 3. Install and start

```bash
pnpm install
pnpm db:check     # should print ✔ MongoDB connected
pnpm dev          # starts all four services
```

| Service | URL |
|---|---|
| Dashboard and website | http://localhost:3000 |
| API | http://localhost:4000 (health check: `/health`) |
| Public viewer | http://localhost:5173/&lt;linkId&gt; |
| Viewer demo (no login needed) | http://localhost:5173/demo?demo |

### 4. Try it

1. Run `pnpm sample` to generate `samples/ring.stl` and `samples/ring.obj`.
2. Open http://localhost:3000, register, and upload one of the sample files.
3. Wait a few seconds for processing, open the design in the studio, then **Publish** and open the share link.

To use the admin console, run `pnpm make-admin you@example.com`, then log out and back in. To switch an account's plan, run `pnpm seed you@example.com pro`. No payment integration exists yet.

## Scripts

| Command | What it does |
|---|---|
| `pnpm dev` | Run the API, worker, web and viewer together (`dev:api`, `dev:worker`, `dev:web`, `dev:viewer` run one each) |
| `pnpm typecheck` | Type-check every package |
| `pnpm build` | Production build of every app |
| `pnpm db:check` | Test the MongoDB connection in `.env` |
| `pnpm seed [email] [plan]` | Seed plans; optionally set an account's plan (`free`, `pro` or `business`) |
| `pnpm make-admin <email> [--remove]` | Grant or remove admin console access |
| `pnpm sample` / `showcase` / `leaf-ring` / `flora-ring` | Generate demo jewellery models into `samples/` |
| `pnpm --filter @j3d/worker process-file in.stl out.glb` | Run the processing pipeline on one file without a database or queue |

There is no automated test suite yet. CI runs `pnpm typecheck`, then `pnpm build`, then the pipeline smoke test (`pnpm sample` followed by `process-file`).

## Troubleshooting

- **`❌ Invalid environment (.env)`**: a required variable is missing or wrong. The message names it. Each secret must be 32 bytes in base64.
- **`pnpm db:check` fails**: with Atlas, allow your IP under *Network Access* and check the username and password. With a local server, make sure `mongod` is running.
- **The worker doesn't pick up uploads and designs stay "processing"**: Redis isn't running. Check with `redis-cli ping`.
- **`403 Bad origin` from the API**: cookie-authenticated write requests must come from `APP_ORIGIN`. If you change ports, update the `*_ORIGIN` values in `.env`.
- **A port is already in use**: free port 3000, 4000 or 5173. The viewer uses `--strictPort`.
- **A `package-lock.json` appears**: delete it and reinstall with `pnpm install`.

## Deploy (production)

1. On a fresh Ubuntu 24.04 server, run `DOMAIN=… EMAIL=… bash infra/scripts/server-setup.sh`.
2. Replace `yourdomain.com` in `infra/nginx/sites/sites.conf`. Fill `.env` with the https origins (`app.`, `api.`, `v.`) and set `COOKIE_DOMAIN=.yourdomain.com`.
3. Run `docker compose -f infra/docker-compose.yml --env-file .env up -d --build`. This starts the API, worker, web, viewer, Redis, ClamAV and nginx. To run MongoDB on the server instead of Atlas, add `--profile self-hosted-db`.
4. Schedule `infra/backups/backup.sh` to run daily.

> **Keep `MASTER_KEY` safe and backed up separately.** Every stored file is encrypted with a key wrapped by it. Without it, the files cannot be decrypted.

## Docs

- [MASTER_PLAN.md](MASTER_PLAN.md): product, architecture, security model and roadmap
- [CLAUDE.md](CLAUDE.md): architecture notes and invariants for contributors and AI coding agents
- [docs/](docs/): legal drafts, the CAD export guide for jewellers, and the account deletion policy
