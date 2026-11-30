#!/usr/bin/env bash
# Validates a pilot/production environment file before deploying Ngala boba.
#
# Usage:
#   bash infra/scripts/pilot-preflight.sh [ficheiro.env]
#
# Optional:
#   PILOT_CHECK_DATABASE=1   query the database for demo accounts (requires psql)
#   PG_PSQL_BIN=psql         psql binary override
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
ENV_FILE="${1:-$ROOT/.env}"
PG_PSQL_BIN="${PG_PSQL_BIN:-psql}"

if [[ ! -f "$ENV_FILE" ]]; then
  echo "Ficheiro de ambiente não encontrado: $ENV_FILE" >&2
  exit 1
fi

set -a
# shellcheck disable=SC1090
. "$ENV_FILE"
set +a

failures=()
warnings=()

fail() { failures+=("$1"); }
warn() { warnings+=("$1"); }
ok() { echo "  OK  $1"; }

value() { printf '%s' "${!1:-}"; }

has_placeholder() { [[ "$1" == *"<"* || "$1" == *">"* ]]; }

check_required() {
  local key="$1"
  local value
  value="$(value "$key")"
  if [[ -z "$value" ]]; then
    fail "$key está vazio"
    return 1
  fi
  if has_placeholder "$value"; then
    fail "$key ainda contém um valor de exemplo (<...>)"
    return 1
  fi
  ok "$key definido"
  return 0
}

echo "Preflight de piloto: $ENV_FILE"

# Autenticação e API
JWT_SECRET_VALUE="$(value JWT_SECRET)"
if [[ ${#JWT_SECRET_VALUE} -lt 32 ]]; then
  fail "JWT_SECRET tem de ter pelo menos 32 caracteres"
elif [[ "$JWT_SECRET_VALUE" == *"change-me"* || "$JWT_SECRET_VALUE" == *"local-development"* ]]; then
  fail "JWT_SECRET usa o valor de desenvolvimento"
elif has_placeholder "$JWT_SECRET_VALUE"; then
  fail "JWT_SECRET ainda contém um valor de exemplo"
else
  ok "JWT_SECRET forte"
fi

if [[ "$(value DEV_OTP)" == "false" ]]; then
  ok "DEV_OTP=false"
else
  fail "DEV_OTP tem de ser \"false\" (actual: \"$(value DEV_OTP)\")"
fi

if [[ "$(value SEED_DEMO)" == "true" ]]; then
  fail "SEED_DEMO=true criaria contas de demonstração no ambiente alvo"
elif [[ "$(value SEED_DEMO)" == "false" ]]; then
  ok "SEED_DEMO=false"
else
  warn "SEED_DEMO não está definido; o contentor assume false, mas defini-lo explicitamente é mais seguro"
fi

case "$(value LOG_LEVEL)" in
  info|warn|error|fatal) ok "LOG_LEVEL=$(value LOG_LEVEL)" ;;
  "") fail "LOG_LEVEL não está definido" ;;
  *) fail "LOG_LEVEL=$(value LOG_LEVEL) é demasiado verboso para piloto (usar info ou superior)" ;;
esac

DATABASE_URL_VALUE="$(value DATABASE_URL)"
if [[ -z "$DATABASE_URL_VALUE" ]]; then
  fail "DATABASE_URL está vazio"
elif has_placeholder "$DATABASE_URL_VALUE"; then
  fail "DATABASE_URL ainda contém um valor de exemplo"
else
  host="$(node -e 'try { const u = new URL(process.argv[1]); process.stdout.write(u.hostname); } catch { process.stdout.write(""); }' "$DATABASE_URL_VALUE")"
  if [[ "$host" == "localhost" || "$host" == "127.0.0.1" || "$host" == "::1" ]]; then
    warn "DATABASE_URL aponta para loopback ($host); confirmar que é o host correcto no servidor"
  fi
  ok "DATABASE_URL definido"
fi

PUBLIC_SHARE_BASE_URL_VALUE="$(value PUBLIC_SHARE_BASE_URL)"
if [[ -z "$PUBLIC_SHARE_BASE_URL_VALUE" ]]; then
  fail "PUBLIC_SHARE_BASE_URL está vazio; os links de partilha apontariam para localhost"
elif ! [[ "$PUBLIC_SHARE_BASE_URL_VALUE" =~ ^https?:// ]]; then
  fail "PUBLIC_SHARE_BASE_URL não é uma URL http(s)"
elif has_placeholder "$PUBLIC_SHARE_BASE_URL_VALUE"; then
  fail "PUBLIC_SHARE_BASE_URL ainda contém um valor de exemplo"
else
  ok "PUBLIC_SHARE_BASE_URL=$(value PUBLIC_SHARE_BASE_URL)"
fi

# E-mail transaccional (OTP)
check_required SMTP_HOST || true
if [[ "$(value SMTP_PORT)" =~ ^[0-9]+$ ]]; then
  ok "SMTP_PORT=$(value SMTP_PORT)"
else
  fail "SMTP_PORT tem de ser numérico"
fi
if [[ -z "$(value MAIL_FROM)" ]]; then
  fail "MAIL_FROM está vazio"
else
  ok "MAIL_FROM definido"
fi
if [[ -n "$(value SMTP_USER)" ]] && [[ -z "$(value SMTP_PASSWORD)" ]]; then
  fail "SMTP_USER definido sem SMTP_PASSWORD"
elif [[ -n "$(value SMTP_USER)" ]]; then
  ok "autenticação SMTP configurada"
fi

# Monitorização de erros
SENTRY_DSN_VALUE="$(value SENTRY_DSN)"
if [[ -z "$SENTRY_DSN_VALUE" ]]; then
  fail "SENTRY_DSN está vazio; os erros 5xx não seriam monitorizados"
elif ! [[ "$SENTRY_DSN_VALUE" =~ ^https?:// ]]; then
  fail "SENTRY_DSN não é uma URL http(s)"
elif has_placeholder "$SENTRY_DSN_VALUE"; then
  fail "SENTRY_DSN ainda contém um valor de exemplo"
else
  ok "SENTRY_DSN configurado"
fi
if [[ -z "$(value SENTRY_ENVIRONMENT)" ]]; then
  warn "SENTRY_ENVIRONMENT não definido; usar por exemplo \"pilot\""
else
  ok "SENTRY_ENVIRONMENT=$(value SENTRY_ENVIRONMENT)"
fi

# Armazenamento de imagens
if [[ "$(value STORAGE_DRIVER)" == "s3" ]]; then
  ok "STORAGE_DRIVER=s3"
  for key in S3_BUCKET S3_REGION S3_ACCESS_KEY_ID S3_SECRET_ACCESS_KEY S3_PUBLIC_BASE_URL; do
    check_required "$key" || true
  done
  if [[ -n "$(value S3_PUBLIC_BASE_URL)" && "$(value S3_PUBLIC_BASE_URL)" != https://* ]]; then
    fail "S3_PUBLIC_BASE_URL tem de usar https em piloto"
  fi
else
  fail "STORAGE_DRIVER tem de ser \"s3\" em piloto (actual: \"$(value STORAGE_DRIVER)\")"
fi

# Contas de demonstração na base (opcional)
if [[ "${PILOT_CHECK_DATABASE:-0}" == "1" ]]; then
  if ! command -v "$PG_PSQL_BIN" >/dev/null 2>&1; then
    warn "PILOT_CHECK_DATABASE=1 mas $PG_PSQL_BIN não está disponível"
  else
    normalized="$(node -e 'try { const u = new URL(process.argv[1]); u.searchParams.delete("schema"); process.stdout.write(u.toString()); } catch { process.stdout.write(process.argv[1]); }' "$DATABASE_URL_VALUE")"
    if demo_count="$("$PG_PSQL_BIN" "$normalized" -At -v ON_ERROR_STOP=1 -c "select count(*) from \"User\" where email in ('admin@ngalaboba.ao','ana@exemplo.ao','cliente@exemplo.ao')" 2>/dev/null)"; then
      if [[ "$demo_count" == "0" ]]; then
        ok "sem contas de demonstração na base"
      else
        fail "$demo_count conta(s) de demonstração activas na base"
      fi
    else
      warn "não foi possível consultar a base para procurar contas de demonstração"
    fi
  fi
fi

if [[ ${#warnings[@]} -gt 0 ]]; then
  echo
  for warning in "${warnings[@]}"; do
    echo "AVISO  $warning"
  done
fi

if [[ ${#failures[@]} -gt 0 ]]; then
  echo
  for failure in "${failures[@]}"; do
    echo "FALHA  $failure" >&2
  done
  echo
  echo "Preflight falhou: ${#failures[@]} problema(s). Corrigir antes de arrancar a API." >&2
  exit 1
fi

echo
echo "Preflight concluído sem falhas."
