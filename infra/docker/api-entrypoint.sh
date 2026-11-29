#!/bin/sh
set -eu

cd /app

echo "Applying Prisma migrations..."
pnpm --filter api exec prisma migrate deploy

# Production images must never create demo accounts. The catalog seed
# (categories, geography) is always safe to repeat.
export SEED_DEMO="${SEED_DEMO:-false}"
echo "Seeding catalog (SEED_DEMO=$SEED_DEMO)..."
pnpm --filter api db:seed

exec pnpm --filter api start "$@"
