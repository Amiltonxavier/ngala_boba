#!/usr/bin/env bash
# Consistent logical backup of the Ngala boba PostgreSQL database.
#
# Usage:
#   DATABASE_URL=postgresql://... bash infra/scripts/db-backup.sh
#
# Environment:
#   DATABASE_URL             source database (required)
#   BACKUP_DIR               destination directory (default: <repo>/backups)
#   BACKUP_RETENTION_DAYS    delete local dumps older than this (default: 7)
#   PG_DUMP_BIN / PG_PSQL_BIN  binary overrides (default: pg_dump / psql)
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
DATABASE_URL="${DATABASE_URL:?Defina DATABASE_URL com a base de origem.}"
BACKUP_DIR="${BACKUP_DIR:-$ROOT/backups}"
RETENTION_DAYS="${BACKUP_RETENTION_DAYS:-7}"
PG_DUMP_BIN="${PG_DUMP_BIN:-pg_dump}"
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

SOURCE_URL="$(normalize_database_url "$DATABASE_URL")"

command -v "$PG_DUMP_BIN" >/dev/null 2>&1 || {
  echo "pg_dump não encontrado. Instale postgresql-client-19 ou defina PG_DUMP_BIN." >&2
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
[[ "$RETENTION_DAYS" =~ ^[0-9]+$ ]] || {
  echo "BACKUP_RETENTION_DAYS tem de ser um inteiro não negativo." >&2
  exit 1
}

umask 077
mkdir -p "$BACKUP_DIR"
chmod 700 "$BACKUP_DIR"

stamp="$(date -u +%Y%m%dT%H%M%SZ)"
name="ngala-$stamp.dump"
dump="$BACKUP_DIR/$name"
counts="$dump.counts"
checksum="$dump.sha256"

cleanup_partial() {
  rm -f "$dump" "$counts" "$checksum"
}
trap cleanup_partial ERR

echo "A criar dump de $(redact_database_url "$SOURCE_URL") -> $dump"
"$PG_DUMP_BIN" "$SOURCE_URL" \
  --format=custom \
  --no-owner \
  --no-privileges \
  --file="$dump"
[[ -s "$dump" ]] || {
  echo "pg_dump produziu um ficheiro vazio." >&2
  exit 1
}

"$PG_PSQL_BIN" "$SOURCE_URL" -At -v ON_ERROR_STOP=1 -f "$COUNTS_SQL" > "$counts"
[[ -s "$counts" ]] || {
  echo "Não foi possível recolher as contagens de verificação." >&2
  exit 1
}

(cd "$BACKUP_DIR" && sha256sum "$name" > "$name.sha256")
trap - ERR

while IFS= read -r expired; do
  rm -f "$expired" "$expired.counts" "$expired.sha256"
done < <(find "$BACKUP_DIR" -maxdepth 1 -type f -name 'ngala-*.dump' -mtime "+$RETENTION_DAYS")

echo "Backup concluído: $dump"
echo "Integridade: $checksum"
echo "Contagens de verificação: $counts"
cat "$counts"
echo "Retenção local: $RETENTION_DAYS dias (a limpeza remove dumps mais antigos)."
