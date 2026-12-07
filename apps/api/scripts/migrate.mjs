// Applies the migration history (`prisma migrate deploy`).
//
// PGlite, the embedded development database, has no PostGIS. Instead of
// altering the migration SQL, this script marks the PostGIS migration as
// applied when the extension is unavailable — the exception recorded as
// ruling 40 in docs/IMPLEMENTATION-LEDGER.md. Production is never exempted:
// without PostGIS the command fails and asks for a PostgreSQL/PostGIS database.
import "dotenv/config";
import { spawnSync } from "node:child_process";
import { Client } from "pg";

const POSTGIS_MIGRATION = "20261120000100_postgis_geography";

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  console.error("DATABASE_URL não está definido.");
  process.exit(1);
}

const client = new Client({ connectionString: databaseUrl });
await client.connect();

const availability = await client.query(
  "SELECT count(*)::int AS available FROM pg_available_extensions WHERE name = 'postgis'",
);
const postgisAvailable = availability.rows[0].available > 0;
const history = await client.query(
  'SELECT to_regclass(\'public."_prisma_migrations"\') IS NOT NULL AS present',
);
const postgisApplied = history.rows[0].present
  ? (
      await client.query(
        'SELECT 1 FROM "_prisma_migrations" WHERE migration_name = $1 AND finished_at IS NOT NULL AND rolled_back_at IS NULL',
        [POSTGIS_MIGRATION],
      )
    ).rowCount > 0
  : false;
await client.end();

function runPrisma(args) {
  const result = spawnSync("pnpm", ["exec", "prisma", ...args], { stdio: "inherit" });
  if (result.status !== 0) process.exit(result.status ?? 1);
}

if (!postgisAvailable && !postgisApplied) {
  if (process.env.NODE_ENV === "production") {
    console.error(
      `PostGIS não está disponível nesta base. A migration ${POSTGIS_MIGRATION} tem de ser aplicada num PostgreSQL com PostGIS.`,
    );
    process.exit(1);
  }
  console.warn(
    `PostGIS indisponível (base local embebida): a migration ${POSTGIS_MIGRATION} fica marcada como aplicada. O efeito continua a ser aplicado por \`migrate deploy\` em PostgreSQL/PostGIS.`,
  );
  runPrisma(["migrate", "resolve", "--applied", POSTGIS_MIGRATION]);
}

runPrisma(["migrate", "deploy"]);
