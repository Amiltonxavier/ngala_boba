import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { Client } from "pg";

const apiRoot = fileURLToPath(new URL("../..", import.meta.url));

function withoutSchema(url: string): string {
  const parsed = new URL(url);
  parsed.searchParams.delete("schema");
  return parsed.toString();
}

/**
 * Prepares a dedicated PostgreSQL database for the integration suite:
 * drops the public schema, applies the versioned migrations (so PostGIS
 * geography columns/triggers exist, as in production) and runs the seed.
 * Refuses to touch a database that does not look like a test database.
 */
export default async function setup(): Promise<void> {
  const url = process.env.TEST_DATABASE_URL;
  if (!url) {
    console.warn("TEST_DATABASE_URL não definido: testes de integração serão ignorados.");
    return;
  }

  const database = new URL(url).pathname.replace(/^\//, "");
  if (!/(^|_)test($|_)/.test(database) && process.env.TEST_ALLOW_RESET !== "1") {
    throw new Error(
      `TEST_DATABASE_URL aponta para "${database}". Use uma base com "test" no nome ou TEST_ALLOW_RESET=1.`,
    );
  }
  if (process.env.DATABASE_URL && withoutSchema(process.env.DATABASE_URL) === withoutSchema(url)) {
    throw new Error("TEST_DATABASE_URL não pode ser igual a DATABASE_URL.");
  }

  const client = new Client({ connectionString: withoutSchema(url) });
  await client.connect();
  try {
    await client.query('DROP SCHEMA IF EXISTS public CASCADE');
    await client.query("CREATE SCHEMA public");
  } finally {
    await client.end();
  }

  const commandEnv = { ...process.env, DATABASE_URL: url };
  execFileSync("pnpm", ["exec", "prisma", "migrate", "deploy"], {
    cwd: apiRoot,
    env: commandEnv,
    stdio: "inherit",
  });
  execFileSync("pnpm", ["exec", "tsx", "prisma/seed.ts"], {
    cwd: apiRoot,
    env: commandEnv,
    stdio: "inherit",
  });
}
