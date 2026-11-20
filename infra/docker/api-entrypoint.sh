#!/bin/sh
set -eu

cd /app

echo "Applying Prisma migrations..."
pnpm --filter api exec prisma migrate deploy

echo "Seeding database..."
pnpm --filter api db:seed

exec pnpm --filter api start "$@"
