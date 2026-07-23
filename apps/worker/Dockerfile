FROM node:24-alpine AS base
ENV PNPM_HOME="/pnpm"
ENV PATH="$PNPM_HOME:$PATH"
RUN corepack enable
WORKDIR /app

FROM base AS dependencies
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/web/package.json apps/web/package.json
COPY apps/worker/package.json apps/worker/package.json
COPY packages packages
RUN pnpm install --frozen-lockfile

FROM dependencies AS build
COPY . .
RUN pnpm --filter @agrovest/worker build

FROM node:24-alpine AS runtime
ENV NODE_ENV=production
WORKDIR /app
RUN addgroup --system --gid 1001 agrovest && adduser --system --uid 1001 worker
COPY --from=build --chown=worker:agrovest /app/apps/worker/dist ./apps/worker/dist
COPY --from=build --chown=worker:agrovest /app/packages ./packages
COPY --from=dependencies --chown=worker:agrovest /app/node_modules ./node_modules
COPY --from=dependencies --chown=worker:agrovest /app/apps/worker/node_modules ./apps/worker/node_modules
USER worker
CMD ["node", "--import", "tsx", "apps/worker/dist/index.js"]
