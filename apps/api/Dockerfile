# Run docker build from the repository root, not from apps/api.
FROM node:26-alpine3.24 AS base
WORKDIR /app

# Prisma 5 generates its musl/OpenSSL 3 engine inside this Alpine build.
# Keep OS fixes current; do not add glibc compatibility packages over musl.
RUN apk upgrade --no-cache \
    && apk add --no-cache openssl ca-certificates

# Match the package manager declared by the repository.
RUN npm install --global npm@11.12.1 \
    && npm cache clean --force

FROM base AS dependencies
# bcrypt can compile from source if its prebuilt binary is unavailable.
# These tools stay out of the final runtime image.
RUN apk add --no-cache python3 make g++

# Copy manifests first so source edits can reuse the dependency-install layer.
COPY package.json package-lock.json ./
COPY apps/api/package.json ./apps/api/
COPY apps/web/package.json ./apps/web/
COPY apps/admin/package.json ./apps/admin/
COPY packages/shared/package.json ./packages/shared/

# Install only the API/shared workspaces. Generate Prisma after copying its schema.
RUN PRISMA_SKIP_POSTINSTALL_GENERATE=true npm ci --include=dev \
    --workspace=@showtime/api --workspace=@showtime/shared

FROM dependencies AS build
COPY packages/shared/ ./packages/shared/
COPY apps/api/ ./apps/api/

# Generation uses the schema, not a live database. No migrations or seeds run here.
RUN npm run db:generate --workspace=@showtime/api
RUN npm run build --workspace=@showtime/shared
RUN npm run build --workspace=@showtime/api

# One-off local migration/demo jobs use build tools; the API runtime stays lean.
FROM build AS tooling
COPY devops/scripts/seed-phase2.cjs /app/devops/scripts/seed-phase2.cjs

FROM dependencies AS production-dependencies
# Already-built native modules are retained; install hooks need not run again.
RUN npm prune --omit=dev --ignore-scripts \
    --workspace=@showtime/api --workspace=@showtime/shared

FROM base AS runtime
ENV NODE_ENV=production
ENV PORT=4000

# Runtime executes Node directly. npm/Yarn/Corepack are build tools, not app dependencies.
# Removing unused installers also removes their bundled vulnerable packages.
RUN rm -rf /usr/local/lib/node_modules/npm /usr/local/lib/node_modules/corepack /opt/yarn* \
    && rm -f /usr/local/bin/npm /usr/local/bin/npx /usr/local/bin/corepack /usr/local/bin/yarn /usr/local/bin/yarnpkg

# Preserve workspace links and any workspace-local production dependencies.
# This stage contains manifests/dependencies, not the application source code.
COPY --from=production-dependencies --chown=node:node /app/package.json ./package.json
COPY --from=production-dependencies --chown=node:node /app/node_modules ./node_modules
COPY --from=production-dependencies --chown=node:node /app/apps ./apps
COPY --from=production-dependencies --chown=node:node /app/packages ./packages

# Add only the generated Prisma client and compiled application/shared output.
COPY --from=build --chown=node:node /app/node_modules/.prisma ./node_modules/.prisma
COPY --from=build --chown=node:node /app/packages/shared/dist ./packages/shared/dist
COPY --from=build --chown=node:node /app/apps/api/dist ./apps/api/dist

WORKDIR /app/apps/api
USER node

# Fail the build if required runtime artifacts cannot be loaded as this user.
# This does not start the API or connect to a database.
RUN node -e "require('@showtime/shared'); require('bcrypt'); const { Prisma } = require('@prisma/client'); if (!Prisma.prismaVersion?.client) throw new Error('Missing generated Prisma client');"

# Documents the container port; publishing a host port is a separate run option.
EXPOSE 4000
CMD ["node", "dist/index.js"]

# VM migration/seed jobs need Prisma CLI, not the complete build environment.
# Keep runtime dependencies for the guarded demo seed; do not ship npm, lint,
# TypeScript/esbuild or native compilation tools from the build stage.
FROM runtime AS phase5-tooling
COPY --from=build --chown=node:node /app/node_modules/prisma /app/node_modules/prisma
# Prisma 5.22 CLI's declared dependency closure lives under @prisma.
COPY --from=build --chown=node:node /app/node_modules/@prisma /app/node_modules/@prisma
COPY --from=build --chown=node:node /app/apps/api/prisma/schema.prisma /app/apps/api/prisma/schema.prisma
COPY --from=build --chown=node:node /app/apps/api/prisma/migrations /app/apps/api/prisma/migrations
COPY --chown=node:node devops/scripts/migrate-phase5.cjs /app/devops/scripts/migrate-phase5.cjs
RUN node /app/node_modules/prisma/build/index.js --version
CMD ["node", "/app/devops/scripts/migrate-phase5.cjs"]
