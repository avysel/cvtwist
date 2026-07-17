# Production static site: build dist/ with Node, serve with nginx.
# Used by self-hosted Docker deployments. GitHub Pages uses .github/workflows/pages.yml instead.
# See DEVELOPERS.md → Deployment.

FROM node:24-bookworm AS build

WORKDIR /app

COPY package.json package-lock.json ./
ENV PUPPETEER_SKIP_DOWNLOAD=true
RUN npm ci

# Thumbnails are committed in templates/*/thumbnail-*.webp; Puppeteer/Chromium is unreliable in Docker builders.
ENV SKIP_THUMBNAILS=1

COPY . .
RUN npm run build

FROM nginx:1.27-alpine AS runtime

COPY src/deploy/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 80
