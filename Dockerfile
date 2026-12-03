
FROM node:22.23.4-alpine AS base

# Only non-secret, build-time values: NEXT_PUBLIC_* is inlined into the
# client bundle by `next build`. Secrets (NEXTAUTH_SECRET) are passed at
# runtime by docker-compose.yml so they never end up in an image layer.
ARG NEXT_PUBLIC_API_URL
ARG NEXT_PUBLIC_SHORTCUT_ICLOUD_URL
ARG NEXTAUTH_URL

RUN apk add --no-cache g++ make py3-pip libc6-compat
WORKDIR /usr/src/app
# pnpm 10+ blocks postinstall build scripts by default and breaks the
# install (core-js/sharp) — pin to the major that already works, same
# fix Dockerfile.dev has. Installed once here so both stages below (which
# both `FROM base`) already have it, instead of reinstalling it twice.
RUN npm install -g pnpm@9
EXPOSE 3000


FROM base AS builder
WORKDIR /usr/src/app
# Deps copied and installed BEFORE the rest of the source, so Docker only
# re-runs `pnpm install` when package.json/pnpm-lock.yaml actually change
# — a source-only change (the common case) reuses this cached layer
# instead of reinstalling everything on every deploy.
COPY package.json pnpm-lock.yaml ./
RUN pnpm install
COPY . .
RUN pnpm build

FROM base AS production
WORKDIR /usr/src/app

ENV NODE_ENV=production

RUN addgroup -g 1001 -S nodejs
RUN adduser -S nextjs -u 1001
USER nextjs


ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL
ENV NEXT_PUBLIC_SHORTCUT_ICLOUD_URL=$NEXT_PUBLIC_SHORTCUT_ICLOUD_URL
ENV NEXTAUTH_URL=$NEXTAUTH_URL

# node_modules comes straight from the builder (already has everything
# `pnpm build` needed) — no second install here, it would just get
# overwritten by this COPY anyway.
COPY --from=builder --chown=nextjs:nodejs /usr/src/app/.next ./.next
COPY --from=builder /usr/src/app/node_modules ./node_modules
COPY --from=builder /usr/src/app/package.json ./package.json
COPY --from=builder /usr/src/app/public ./public
# Read by `next start` at runtime, not only at build time: next.config.js
# (i18n routing) requires next-i18next.config.js, which serverSideTranslations
# also loads on every request. Until the prod compose stopped bind-mounting
# the checkout these came from the host — without them every page 500s.
COPY --from=builder /usr/src/app/next.config.js ./next.config.js
COPY --from=builder /usr/src/app/next-i18next.config.js ./next-i18next.config.js

# next directly (not pnpm): pnpm writes to its home and the prod compose
# mounts the filesystem read-only. Exec form so SIGTERM reaches Next.
CMD ["node", "node_modules/next/dist/bin/next", "start"]
