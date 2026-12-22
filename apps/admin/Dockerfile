# Build from the repository root: the admin app also needs packages/shared.
FROM node:26-bookworm-slim AS build
WORKDIR /app

RUN npm install --global npm@11.12.1

# Copy workspace manifests first to reuse the dependency layer on code changes.
COPY package.json package-lock.json ./
COPY apps/api/package.json ./apps/api/
COPY apps/web/package.json ./apps/web/
COPY apps/admin/package.json ./apps/admin/
COPY packages/shared/package.json ./packages/shared/
RUN PRISMA_SKIP_POSTINSTALL_GENERATE=true npm ci --include=dev \
    --workspace=@showtime/admin --workspace=@showtime/shared

COPY packages/shared/ ./packages/shared/
COPY apps/admin/ ./apps/admin/
RUN npm run build --workspace=@showtime/shared

# Public browser configuration is compiled into the files by Vite.
# The admin API uses /api/admin, unlike the customer API's /api prefix.
# Default to this website's origin; explicit deployment URLs remain optional.
# Never pass passwords or secret API keys as VITE_* build arguments.
ARG VITE_API_URL=/api/admin
RUN npm run build --workspace=@showtime/admin

FROM nginx:alpine AS runtime
ENV API_UPSTREAM=api:4000
ENV NGINX_RESOLVER=127.0.0.11
ENV NGINX_ENVSUBST_FILTER="^(API_UPSTREAM|NGINX_RESOLVER)$"
RUN apk upgrade --no-cache \
    && rm -rf /usr/share/nginx/html/*
COPY devops/nginx/spa.conf /etc/nginx/templates/default.conf.template
COPY --from=build /app/apps/admin/dist/ /usr/share/nginx/html/
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
