# ─── Stage 1: Build ──────────────────────────────────────────
FROM node:20-alpine AS builder
WORKDIR /app

# Copy entire monorepo structure needed for build
COPY packages/shared ./packages/shared
COPY apps/api ./apps/api

# Build shared package
WORKDIR /app/packages/shared
RUN npm install && npm run build

# Build API
WORKDIR /app/apps/api
RUN npm install
RUN npm run build

# ─── Stage 2: Production ─────────────────────────────────────
FROM node:20-alpine AS production
WORKDIR /app

# Copy and install shared package with its deps (needed at runtime)
COPY packages/shared/package*.json ./packages/shared/
WORKDIR /app/packages/shared
RUN npm install --only=production
COPY --from=builder /app/packages/shared/dist ./dist

# Install API production deps and copy dist
WORKDIR /app/apps/api
COPY apps/api/package*.json ./
RUN npm install --only=production && npm cache clean --force
COPY --from=builder /app/apps/api/dist ./dist

RUN addgroup -S appgroup && adduser -S appuser -G appgroup \
  && chown -R appuser:appgroup /app
USER appuser

EXPOSE 3001
HEALTHCHECK --interval=30s --timeout=10s --retries=3 \
  CMD wget -qO- http://localhost:3001/health || exit 1

CMD ["node", "dist/main.js"]
