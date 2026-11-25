FROM node:26.13.1-alpine3.23 AS base
WORKDIR /app
RUN if ! corepack enable; then npm install -g corepack@latest && corepack enable; fi \
 && corepack prepare pnpm@9.12.3 --activate

FROM base AS deps
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml turbo.json tsconfig.base.json ./
COPY apps/api/package.json apps/api/package.json
COPY apps/mobile/package.json apps/mobile/package.json
COPY packages/contracts/package.json packages/contracts/package.json
COPY packages/shared/package.json packages/shared/package.json
RUN pnpm install --frozen-lockfile

FROM deps AS build
COPY . .
RUN pnpm --filter api exec prisma generate \
 && pnpm --filter api... run build

FROM base AS runtime
ENV NODE_ENV=production
COPY --from=build /app /app
RUN chmod +x /app/infra/docker/api-entrypoint.sh
USER node
EXPOSE 3000
ENTRYPOINT ["sh", "/app/infra/docker/api-entrypoint.sh"]
