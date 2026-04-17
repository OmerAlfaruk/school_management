# ─── Stage 1: Build ──────────────────────────────────────────
FROM node:20-alpine AS builder
WORKDIR /app

# Build shared package
COPY packages/shared/package*.json ./packages/shared/
COPY packages/shared/tsconfig.json ./packages/shared/
COPY packages/shared/src ./packages/shared/src
WORKDIR /app/packages/shared
RUN npm install && npm run build

# Install web deps
WORKDIR /app/apps/web
COPY apps/web/package*.json ./
RUN npm install

# Copy source and build
COPY apps/web/tsconfig.json apps/web/next.config.js ./
COPY apps/web/postcss.config.js apps/web/tailwind.config.ts ./
COPY apps/web/next-env.d.ts ./
COPY apps/web/src ./src

ENV NEXT_TELEMETRY_DISABLED=1
RUN npm run build

# ─── Stage 2: Production ─────────────────────────────────────
FROM node:20-alpine AS production
WORKDIR /app

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1

# Install only production deps
COPY apps/web/package*.json ./
RUN npm install --only=production

# Copy built output (regular .next, not standalone)
COPY --from=builder /app/apps/web/.next ./.next
COPY --from=builder /app/apps/web/public ./public 2>/dev/null || true
COPY apps/web/next.config.js ./

RUN addgroup -S appgroup && adduser -S appuser -G appgroup \
  && chown -R appuser:appgroup /app
USER appuser

EXPOSE 3000
CMD ["node_modules/.bin/next", "start"]
