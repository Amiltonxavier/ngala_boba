#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
COMPOSE_FILE="$ROOT/infra/docker/docker-compose.yml"

if [[ ! -f "$ROOT/.env" ]]; then
  cp "$ROOT/.env.example" "$ROOT/.env"
  echo "Created .env from .env.example — review local values before deploying."
fi

docker compose --env-file "$ROOT/.env" -f "$COMPOSE_FILE" config --quiet

for script in "$ROOT"/infra/scripts/*.sh "$ROOT"/infra/docker/api-entrypoint.sh; do
  bash -n "$script"
done

cd "$ROOT"
pnpm lint
pnpm typecheck
pnpm test
