# syntax=docker/dockerfile:1.7
# Production image for the landing: Next.js standalone server on :3000.
#
#   docker compose --env-file .env build
#   docker compose --env-file .env up -d
#
# EMOJI_RESOLVER_BOT_TOKEN reaches `next build` as a BuildKit secret (never a build arg or an image layer):
# the emoji library, its pack pages and the sitemap are prerendered with it. Without it the build still
# succeeds, but those pages ship empty until their cache refreshes at runtime. Every other secret
# (MOSAIC_BOT_TOKEN, ANTHROPIC_API_KEY) is read only at runtime, from the env_file in docker-compose.yml.

ARG NODE_IMAGE=node:22-bookworm-slim@sha256:43ac6c60b8f89723f746e8a92ce91abd5017e627ce1ddfe4238355d3a30b772c

FROM ${NODE_IMAGE} AS deps
WORKDIR /app
COPY package.json package-lock.json ./
# Install scripts stay on: ffmpeg-static downloads its Linux binary here (the mosaic check runs it).
RUN --mount=type=cache,target=/root/.npm,sharing=locked \
    npm ci --no-audit --no-fund

FROM deps AS builder
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
COPY . .
RUN --mount=type=cache,target=/app/.next/cache,sharing=locked \
    --mount=type=secret,id=emoji_resolver_bot_token \
    EMOJI_RESOLVER_BOT_TOKEN="$(cat /run/secrets/emoji_resolver_bot_token 2>/dev/null || true)" \
    npm run build

FROM ${NODE_IMAGE} AS runner
WORKDIR /app
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0

# server.js plus only the traced node_modules (next, react, sharp, ffmpeg-static's binary, ...).
COPY --from=builder --chown=node:node /app/.next/standalone ./
COPY --from=builder --chown=node:node /app/.next/static ./.next/static
COPY --from=builder --chown=node:node /app/public ./public
USER node

EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
    CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||'3000')+'/robots.txt').then(r=>{if(!r.ok)process.exit(1)}).catch(()=>process.exit(1))"
CMD ["node", "server.js"]
