#!/bin/sh
set -eu

cd /app

echo "Applying Prisma migrations..."
pnpm --filter api exec prisma migrate deploy

# `migrate status` fails (exit 1) while any migration is still pending, so the
# image never starts the API against a schema older than the migration history.
echo "Verifying migration state..."
pnpm --filter api exec prisma migrate status

# Production images must never create demo accounts. The catalog seed
# (categories, geography) is always safe to repeat.
export SEED_DEMO="${SEED_DEMO:-false}"
echo "Seeding catalog (SEED_DEMO=$SEED_DEMO)..."
pnpm --filter api db:seed

exec pnpm --filter api start "$@"
