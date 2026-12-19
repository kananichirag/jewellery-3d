# Jewellery 3D Platform

Jewellers upload a CAD file and get a protected, realistic 360° 3D view to share as a link, QR code or WhatsApp message.
See **[MASTER_PLAN.md](MASTER_PLAN.md)** for the full plan. This repo contains **Phase 0 + Phase 1 (MVP)**.

## What's here

| Path | What |
|---|---|
| `apps/api` | Fastify API: auth (email+password, email OTP, Google), chunked uploads, designs, QR, public viewer API |
| `apps/worker` | BullMQ worker: converts GLB/GLTF/STL/OBJ/3DM → split parts → metal/stone guess → random names → watermark → Draco → encrypted |
| `apps/web` | Next.js: marketing site, legal pages, dashboard, 3D editor |
| `apps/viewer` | Vite: public 360° viewer at `v.<domain>/<linkId>` (chunks decrypted in a Web Worker) |
| `apps/mobile` | Placeholder for the Phase 2 Android app |
| `packages/materials` | The shared 3D stage: metal + diamond refraction, lighting, quality modes |
| `packages/shared` | Material presets, types, validation, plan defaults |
| `packages/crypto` | AES-256-GCM helpers (Node + WebCrypto) |
| `packages/server-core` | Config, Mongoose models, encrypted file storage |
| `infra/` | Docker Compose, nginx, server hardening, encrypted backups |
| `docs/` | Privacy policy, terms (drafts), CAD export guide, account deletion |

## Run locally

Needs Node 22 (`nvm use`), pnpm, Redis (`brew services start redis`) and a MongoDB (Atlas) connection string.

```bash
cp .env.example .env        # then fill MONGODB_URI and the three secrets (openssl rand -base64 32)
pnpm install
pnpm dev                    # api :4000 · worker · web :3000 · viewer :5173
```

Open http://localhost:3000, create an account, and upload `samples/ring.stl` (run `pnpm sample` to generate it).
Without SMTP settings, email codes are printed in the API console.

Useful:
- `pnpm seed you@example.com pro`: switch an account's plan (no payments yet)
- `pnpm --filter @j3d/worker process-file in.stl out.glb`: run the pipeline on one file, without DB or queue
- `pnpm typecheck` / `pnpm build`

## Deploy

1. On a fresh Ubuntu 24.04 server: `DOMAIN=… EMAIL=… bash infra/scripts/server-setup.sh`
2. Replace `yourdomain.com` in `infra/nginx/sites/sites.conf`, and fill `.env` with https origins and `COOKIE_DOMAIN=.yourdomain.com`
3. `docker compose -f infra/docker-compose.yml --env-file .env up -d --build`
4. Schedule `infra/backups/backup.sh` daily. **Keep `MASTER_KEY` safe and separate**: without it, stored files can't be decrypted.
