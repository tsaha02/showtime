# Build from the repository root: the web app also needs packages/shared.
FROM node:24-bookworm-slim AS build
WORKDIR /app

RUN npm install --global npm@11.12.1

# Copy workspace manifests first to reuse the dependency layer on code changes.
COPY package.json package-lock.json ./
COPY apps/api/package.json ./apps/api/
COPY apps/web/package.json ./apps/web/
COPY apps/admin/package.json ./apps/admin/
COPY packages/shared/package.json ./packages/shared/
RUN PRISMA_SKIP_POSTINSTALL_GENERATE=true npm ci --include=dev \
    --workspace=@showtime/web --workspace=@showtime/shared

COPY packages/shared/ ./packages/shared/
COPY apps/web/ ./apps/web/
RUN npm run build --workspace=@showtime/shared

# Public browser configuration is compiled into the files by Vite.
# Default to this website's origin; explicit deployment URLs remain optional.
# Never pass passwords or secret API keys as VITE_* build arguments.
ARG VITE_API_URL=/api
ARG VITE_SOCKET_URL=
RUN npm run build --workspace=@showtime/web

FROM nginx:alpine AS runtime
ENV API_UPSTREAM=api:4000
ENV NGINX_RESOLVER=127.0.0.11
ENV NGINX_ENVSUBST_FILTER="^(API_UPSTREAM|NGINX_RESOLVER)$"
# Remove Nginx's example site before adding the built website.
RUN apk upgrade --no-cache \
    && rm -rf /usr/share/nginx/html/*
# The official image fills these two runtime settings when the container starts.
COPY devops/nginx/spa.conf /etc/nginx/templates/default.conf.template
COPY --from=build /app/apps/web/dist/ /usr/share/nginx/html/
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
