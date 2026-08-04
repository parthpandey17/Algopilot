# Backend API image — small, production-only deps, non-root, with a healthcheck.
FROM node:22-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --no-audit --no-fund

FROM node:22-alpine AS run
ENV NODE_ENV=production
WORKDIR /app
# Copy resolved production node_modules and source
COPY --from=deps /app/node_modules ./node_modules
COPY package.json ./
COPY src ./src
# Run as the built-in unprivileged 'node' user
USER node
EXPOSE 4000
# Liveness: the API's own health endpoint
HEALTHCHECK --interval=30s --timeout=3s --start-period=10s --retries=3 \
  CMD wget -qO- http://127.0.0.1:4000/api/v1/health || exit 1
CMD ["node", "src/server.js"]
