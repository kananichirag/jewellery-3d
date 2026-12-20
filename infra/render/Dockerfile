# Render (development hosting): API + 3D worker in one container, started by infra/render/start.mjs.
# Build context is the repo root (see render.yaml). Production uses the root Dockerfile's separate targets.
FROM node:22-bookworm-slim
ENV PNPM_HOME=/pnpm PATH=/pnpm:$PATH NODE_ENV=production
RUN corepack enable && corepack prepare pnpm@10.0.0 --activate
WORKDIR /repo
COPY . .
# Only what the API and the worker need (plus their workspace packages); NODE_ENV is overridden so build tools install
RUN NODE_ENV=development pnpm install --frozen-lockfile --filter @j3d/api... --filter @j3d/worker... \
 && pnpm --filter @j3d/api build && pnpm --filter @j3d/worker build
# Encrypted files live here. On Render's free plan this disk is wiped on every restart/redeploy;
# attach a persistent disk at /repo/storage (paid plans) to keep them.
RUN mkdir -p /repo/storage && chown -R node:node /repo/storage
USER node
EXPOSE 4000
CMD ["node", "infra/render/start.mjs"]
