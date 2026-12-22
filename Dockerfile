# One multi-stage build for every app:  docker build --target api|worker|web|viewer .
FROM node:22-bookworm-slim AS base
ENV PNPM_HOME=/pnpm PATH=/pnpm:$PATH
RUN corepack enable && corepack prepare pnpm@10.0.0 --activate
WORKDIR /repo

FROM base AS build
# Build-time public URLs for the frontends
ARG NEXT_PUBLIC_API_ORIGIN NEXT_PUBLIC_VIEWER_ORIGIN NEXT_PUBLIC_BRAND_NAME NEXT_PUBLIC_SITE_URL NEXT_PUBLIC_GOOGLE_CLIENT_ID NEXT_PUBLIC_SUPPORT_EMAIL NEXT_PUBLIC_SUPPORT_WHATSAPP VITE_API_ORIGIN VITE_BRAND_NAME PUBLIC_DOMAIN
ENV NEXT_PUBLIC_API_ORIGIN=$NEXT_PUBLIC_API_ORIGIN NEXT_PUBLIC_VIEWER_ORIGIN=$NEXT_PUBLIC_VIEWER_ORIGIN \
    NEXT_PUBLIC_BRAND_NAME=$NEXT_PUBLIC_BRAND_NAME NEXT_PUBLIC_SITE_URL=$NEXT_PUBLIC_SITE_URL NEXT_PUBLIC_GOOGLE_CLIENT_ID=$NEXT_PUBLIC_GOOGLE_CLIENT_ID \
    NEXT_PUBLIC_SUPPORT_EMAIL=$NEXT_PUBLIC_SUPPORT_EMAIL NEXT_PUBLIC_SUPPORT_WHATSAPP=$NEXT_PUBLIC_SUPPORT_WHATSAPP \
    VITE_API_ORIGIN=$VITE_API_ORIGIN VITE_BRAND_NAME=$VITE_BRAND_NAME PUBLIC_DOMAIN=$PUBLIC_DOMAIN \
    NEXT_TELEMETRY_DISABLED=1
COPY . .
RUN pnpm install --frozen-lockfile
RUN pnpm --filter @j3d/api build && pnpm --filter @j3d/worker build \
 && pnpm --filter @j3d/viewer build && pnpm --filter @j3d/web build

# ── API ─────────────────────────────────────────────────────────────
FROM base AS api
ENV NODE_ENV=production
COPY --from=build /repo /repo
RUN pnpm --filter @j3d/api deploy --prod --legacy /app && cp -r /repo/apps/api/dist /app/dist \
 && mkdir -p /repo-viewer && cp -r /repo/apps/viewer/dist /repo-viewer/dist && rm -rf /repo
# The API serves viewer index.html with per-link CSP (see routes/viewer.ts)
RUN mkdir -p /app/apps/viewer && mv /repo-viewer/dist /app/apps/viewer/dist && touch /app/pnpm-workspace.yaml
WORKDIR /app
USER node
EXPOSE 4000
CMD ["node", "dist/index.js"]

# ── Worker ──────────────────────────────────────────────────────────
FROM base AS worker
ENV NODE_ENV=production
COPY --from=build /repo /repo
RUN pnpm --filter @j3d/worker deploy --prod --legacy /app && cp -r /repo/apps/worker/dist /app/dist && rm -rf /repo && touch /app/pnpm-workspace.yaml
WORKDIR /app
USER node
CMD ["node", "dist/index.js"]

# ── Web (Next.js standalone) ────────────────────────────────────────
FROM node:22-bookworm-slim AS web
ENV NODE_ENV=production PORT=3000 HOSTNAME=0.0.0.0 NEXT_TELEMETRY_DISABLED=1
WORKDIR /app
COPY --from=build /repo/apps/web/.next/standalone ./
COPY --from=build /repo/apps/web/.next/static ./apps/web/.next/static
COPY --from=build /repo/apps/web/public ./apps/web/public
COPY --from=build /repo/docs ./docs
USER node
EXPOSE 3000
WORKDIR /app/apps/web
CMD ["node", "server.js"]

# ── Viewer static files (served by nginx) ───────────────────────────
FROM nginx:1.27-alpine AS viewer
COPY --from=build /repo/apps/viewer/dist /usr/share/nginx/html
