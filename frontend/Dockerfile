# Frontend image — build the SPA, then serve it from nginx (static + /api proxy).
FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
# API is same-origin in production (nginx proxies /api), so the default base is correct.
RUN npm run build

FROM nginx:1.27-alpine AS run
# Static assets
COPY --from=build /app/dist /usr/share/nginx/html
# SPA + reverse-proxy config
COPY nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
HEALTHCHECK --interval=30s --timeout=3s --retries=3 CMD wget -qO- http://127.0.0.1/ >/dev/null 2>&1 || exit 1
