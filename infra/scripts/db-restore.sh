#!/usr/bin/env bash
# Restores a Ngala boba dump into a clean PostgreSQL database and verifies it.
#
# Usage:
#   RESTORE_DATABASE_URL=postgresql://.../ngala_restore \
#     bash infra/scripts/db-restore.sh backups/ngala-<stamp>.dump --yes
#
# Environment:
#   RESTORE_DATABASE_URL   clean target database (required, never the source)
#   RESTORE_CONFIRM=yes    alternative to the --yes flag (for non-interactive runs)
#   PG_RESTORE_BIN / PG_PSQL_BIN  binary overrides (default: pg_restore / psql)
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
DUMP="${1:-}"
CONFIRM="${2:-}"
RESTORE_DATABASE_URL="${RESTORE_DATABASE_URL:?Defina RESTORE_DATABASE_URL com uma base limpa de destino.}"
PG_RESTORE_BIN="${PG_RESTORE_BIN:-pg_restore}"
PG_PSQL_BIN="${PG_PSQL_BIN:-psql}"
COUNTS_SQL="$ROOT/infra/scripts/db-counts.sql"

# Prisma URLs carry ?schema=public, which libpq rejects; also keep passwords
# out of the logs.
normalize_database_url() {
  node -e 'try { const u = new URL(process.argv[1]); u.searchParams.delete("schema"); process.stdout.write(u.toString()); } catch { process.stdout.write(process.argv[1]); }' "$1"
}
redact_database_url() {
  node -e 'try { const u = new URL(process.argv[1]); if (u.password) u.password = "***"; process.stdout.write(u.toString()); } catch { process.stdout.write("base configurada"); }' "$1"
}
TARGET_URL="$(normalize_database_url "$RESTORE_DATABASE_URL")"

[[ -n "$DUMP" ]] || {
  echo "Uso: RESTORE_DATABASE_URL=... bash infra/scripts/db-restore.sh <ficheiro.dump> --yes" >&2
  exit 2
}
[[ -s "$DUMP" ]] || {
  echo "Dump não encontrado ou vazio: $DUMP" >&2
  exit 1
}
if [[ "$CONFIRM" != "--yes" && "${RESTORE_CONFIRM:-}" != "yes" ]]; then
  echo "O restauro apaga os objectos da base de destino." >&2
  echo "Repita com --yes ou RESTORE_CONFIRM=yes depois de confirmar a base de destino." >&2
  exit 2
fi
if [[ -n "${DATABASE_URL:-}" && "$(normalize_database_url "$DATABASE_URL")" == "$TARGET_URL" ]]; then
  echo "RESTORE_DATABASE_URL coincide com DATABASE_URL; escolha uma base limpa." >&2
  exit 1
fi
command -v "$PG_RESTORE_BIN" >/dev/null 2>&1 || {
  echo "pg_restore não encontrado. Instale postgresql-client-19 ou defina PG_RESTORE_BIN." >&2
  exit 1
}
command -v "$PG_PSQL_BIN" >/dev/null 2>&1 || {
  echo "psql não encontrado. Instale postgresql-client-19 ou defina PG_PSQL_BIN." >&2
  exit 1
}
[[ -f "$COUNTS_SQL" ]] || {
  echo "Consulta de contagens em falta: $COUNTS_SQL" >&2
  exit 1
}

dump_dir="$(cd "$(dirname "$DUMP")" && pwd)"
dump_name="$(basename "$DUMP")"
checksum="$dump_dir/$dump_name.sha256"
if [[ -f "$checksum" ]]; then
  echo "A verificar integridade de $dump_name..."
  (cd "$dump_dir" && sha256sum -c "$dump_name.sha256")
else
  echo "Aviso: $checksum não existe; o restauro continua sem verificação de integridade." >&2
fi

echo "A restaurar $DUMP em $(redact_database_url "$TARGET_URL")..."
"$PG_RESTORE_BIN" \
  --dbname="$TARGET_URL" \
  --clean \
  --if-exists \
  --no-owner \
  --no-privileges \
  --single-transaction \
  --exit-on-error \
  "$DUMP"

actual_counts="$(mktemp)"
trap 'rm -f "$actual_counts"' EXIT
"$PG_PSQL_BIN" "$TARGET_URL" -At -v ON_ERROR_STOP=1 -f "$COUNTS_SQL" > "$actual_counts"

echo "Contagens restauradas:"
cat "$actual_counts"

expected_counts="$dump_dir/$dump_name.counts"
if [[ -f "$expected_counts" ]]; then
  if ! diff -u "$expected_counts" "$actual_counts"; then
    echo "As contagens restauradas não coincidem com as do backup." >&2
    exit 1
  fi
  echo "Verificação concluída: contagens coincidem com o backup."
else
  echo "Aviso: $expected_counts não existe; não foi possível comparar contagens." >&2
fi
