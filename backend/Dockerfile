# Captains Portal API (Express + Mongoose + Prisma on MongoDB)
# Build:  docker build -t captains-portal-api ./backend
# Run:    docker run --env-file backend/.env -p 5000:5000 -v cp-backups:/app/backups captains-portal-api

# Debian slim (not Alpine): Prisma's engines need OpenSSL and glibc.
FROM node:22-bookworm-slim AS base
RUN apt-get update \
  && apt-get install -y --no-install-recommends openssl ca-certificates \
  && rm -rf /var/lib/apt/lists/*
WORKDIR /app

# ---- Build: install everything, compile TypeScript, then drop dev dependencies ----
FROM base AS build
COPY package.json package-lock.json ./
# postinstall runs `prisma generate`, which needs the schema
COPY prisma ./prisma
RUN npm ci
COPY tsconfig.json ./
COPY src ./src
RUN npm run build && npm prune --omit=dev

# ---- Runtime: compiled JS + production dependencies only, as a non-root user ----
FROM base AS runtime
ENV NODE_ENV=production \
    PORT=5000
COPY --from=build --chown=node:node /app/package.json ./
COPY --from=build --chown=node:node /app/node_modules ./node_modules
COPY --from=build --chown=node:node /app/prisma ./prisma
COPY --from=build --chown=node:node /app/dist ./dist
# Weekly backups are written here: mount a volume so they survive container restarts.
RUN mkdir -p /app/backups && chown node:node /app/backups
VOLUME ["/app/backups"]
USER node
EXPOSE 5000
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||5000)+'/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "dist/server.js"]
