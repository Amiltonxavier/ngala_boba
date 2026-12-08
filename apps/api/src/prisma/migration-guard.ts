import { existsSync, readdirSync, statSync } from "node:fs";
import { resolve } from "node:path";
import { PrismaService } from "./prisma.service";

/** Directories checked, in order, from the process working directory. */
const MIGRATIONS_DIRS = ["prisma/migrations", "apps/api/prisma/migrations"] as const;

function connectionTarget(databaseUrl: string): string {
  try {
    const url = new URL(databaseUrl);
    const host = url.hostname || "(desconhecido)";
    const port = url.port || "5432";
    return `${host}:${port}`;
  } catch {
    return "(DATABASE_URL inválida)";
  }
}

function isDatabaseUnreachable(error: unknown): boolean {
  const candidate = error as { code?: string; name?: string; message?: string } | null;
  if (candidate?.code === "P1001" || candidate?.name === "DatabaseNotReachable") return true;
  const message = candidate?.message ?? "";
  return message.includes("Can't reach database server") || message.includes("ECONNREFUSED");
}

export class DatabaseConnectionError extends Error {
  constructor(
    readonly target: string,
    readonly causeError: unknown,
  ) {
    super(
      [
        `Não foi possível ligar à base de dados em ${target}.`,
        "A API só arranca quando a base de dados está acessível.",
        "Confirme se o PostgreSQL está activo e se DATABASE_URL aponta para o host/porta correctos.",
      ].join("\n"),
    );
    this.name = "DatabaseConnectionError";
  }
}

export function asDatabaseConnectionError(
  error: unknown,
  databaseUrl: string,
): DatabaseConnectionError | null {
  if (!isDatabaseUnreachable(error)) return null;
  return new DatabaseConnectionError(connectionTarget(databaseUrl), error);
}

/**
 * PGlite (development) has no PostGIS. The migration is still part of the
 * history and must run on PostgreSQL/PostGIS, so the local scripts mark it as
 * applied instead (ruling 40 of docs/IMPLEMENTATION-LEDGER.md).
 */
export const POSTGIS_MIGRATION = "20261120000100_postgis_geography";

export class PendingMigrationsError extends Error {
  constructor(readonly pending: string[]) {
    super(
      [
        `A base de dados está atrasada: ${pending.length} migration(s) por aplicar.`,
        ...pending.map((name) => `  - ${name}`),
        "",
        "A API não arranca com o schema desactualizado, porque o Prisma só falha",
        "no primeiro pedido que usa a coluna em falta.",
        "Aplica-as com `pnpm --filter api db:migrate` e confirma com",
        "`pnpm --filter api db:status`.",
        "Para arrancar sem esta verificação (testes/ferramentas que criam a base",
        "por outro caminho), define SKIP_MIGRATION_CHECK=1.",
      ].join("\n"),
    );
    this.name = "PendingMigrationsError";
  }
}

export function findMigrationsDir(cwd: string = process.cwd()): string {
  const found = MIGRATIONS_DIRS.map((dirname) => resolve(cwd, dirname)).find(
    (candidate) => existsSync(candidate) && statSync(candidate).isDirectory(),
  );
  if (!found) {
    throw new Error(`Não encontrei a pasta prisma/migrations a partir de ${cwd}.`);
  }
  return found;
}

export function listLocalMigrations(dir: string = findMigrationsDir()): string[] {
  return readdirSync(dir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort();
}

export function pendingMigrations(local: readonly string[], applied: readonly string[]): string[] {
  const done = new Set(applied);
  return local.filter((name) => !done.has(name));
}

export function assertMigrationsCurrent(
  local: readonly string[],
  applied: readonly string[],
  options: { skip?: boolean } = {},
): void {
  if (options.skip) return;
  const pending = pendingMigrations(local, applied);
  if (pending.length > 0) throw new PendingMigrationsError(pending);
}

function isMissingMigrationsTable(error: unknown): boolean {
  const candidate = error as { code?: string; meta?: { code?: string } } | null;
  return candidate?.code === "P2021" || candidate?.meta?.code === "42P01";
}

export async function readAppliedMigrations(prisma: PrismaService): Promise<string[]> {
  try {
    const rows = await prisma.$queryRaw<Array<{ migration_name: string }>>`
      SELECT migration_name FROM "_prisma_migrations"
      WHERE finished_at IS NOT NULL AND rolled_back_at IS NULL
    `;
    return rows.map((row) => row.migration_name);
  } catch (error) {
    // A database created outside the history (`db push`) has no history table,
    // which is exactly the case this guard exists to catch.
    if (isMissingMigrationsTable(error)) return [];
    throw error;
  }
}

export interface MigrationCheckOptions {
  /** Escape hatch for tests/tools that provision the schema another way. */
  skip?: boolean;
  cwd?: string;
  log?: (message: string, level?: "info" | "warn") => void;
}

export async function ensureMigrationsCurrent(
  prisma: PrismaService,
  options: MigrationCheckOptions = {},
): Promise<void> {
  if (options.skip) {
    options.log?.(
      "SKIP_MIGRATION_CHECK activo: a verificação do histórico de migrations foi ignorada.",
      "warn",
    );
    return;
  }
  const local = listLocalMigrations(findMigrationsDir(options.cwd));
  const applied = await readAppliedMigrations(prisma);
  assertMigrationsCurrent(local, applied);
  options.log?.(`Schema em dia: ${local.length} migrations aplicadas.`);
}
