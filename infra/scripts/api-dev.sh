#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
COMPOSE_FILE="$ROOT/infra/docker/docker-compose.yml"

if [[ ! -f "$ROOT/.env" ]]; then
  cp "$ROOT/.env.example" "$ROOT/.env"
  echo "Created .env from .env.example — review local values before deploying."
fi

docker compose --env-file "$ROOT/.env" -f "$COMPOSE_FILE" up -d --build
docker compose --env-file "$ROOT/.env" -f "$COMPOSE_FILE" logs -f api
