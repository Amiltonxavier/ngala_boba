import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import {
  asDatabaseConnectionError,
  assertMigrationsCurrent,
  DatabaseConnectionError,
  ensureMigrationsCurrent,
  findMigrationsDir,
  listLocalMigrations,
  pendingMigrations,
  PendingMigrationsError,
  readAppliedMigrations,
} from "../src/prisma/migration-guard";

const local = ["20261120000000_init", "20261130000000_user_phone_unique", "20261205000000_service_mode"];
const tempDirs: string[] = [];

function tempDir(): string {
  const dir = mkdtempSync(join(tmpdir(), "ngala-migrations-"));
  tempDirs.push(dir);
  return dir;
}

afterAll(() => {
  for (const dir of tempDirs) rmSync(dir, { recursive: true, force: true });
});

describe("migration guard", () => {
  it("only reports local migrations missing from the applied history", () => {
    expect(pendingMigrations(local, [local[0], local[2]])).toEqual([local[1]]);
    expect(pendingMigrations(local, [...local, "20260101000000_extra"])).toEqual([]);
  });

  it("refuses to continue with pending migrations and names them", () => {
    const error = (() => {
      try {
        assertMigrationsCurrent(local, [local[0]]);
      } catch (caught) {
        return caught;
      }
      return null;
    })();

    expect(error).toBeInstanceOf(PendingMigrationsError);
    const pendingError = error as PendingMigrationsError;
    expect(pendingError.pending).toEqual([local[1], local[2]]);
    expect(pendingError.message).toContain(local[1]);
    expect(pendingError.message).toContain("pnpm --filter api db:migrate");
    expect(pendingError.message).toContain("SKIP_MIGRATION_CHECK=1");
  });

  it("accepts an up-to-date database", () => {
    expect(() => assertMigrationsCurrent(local, local)).not.toThrow();
  });

  it("honours the documented escape hatch", () => {
    expect(() => assertMigrationsCurrent(local, [], { skip: true })).not.toThrow();
  });

  it("lists migration folders in order and ignores files", () => {
    const dir = tempDir();
    mkdirSync(join(dir, "20261201000000_b"));
    mkdirSync(join(dir, "20261120000000_a"));
    writeFileSync(join(dir, "README.md"), "not a migration");
    expect(listLocalMigrations(dir)).toEqual(["20261120000000_a", "20261201000000_b"]);
  });

  it("fails with an explicit error when prisma/migrations is missing", () => {
    expect(() => findMigrationsDir(tempDir())).toThrow(/prisma\/migrations/);
  });

  it("identifies unreachable database errors with target host and port", () => {
    const error = asDatabaseConnectionError(
      { code: "P1001", name: "DatabaseNotReachable", message: "Can't reach database server at 127.0.0.1:55432" },
      "postgresql://kubika:kubika@127.0.0.1:55432/kubika",
    );
    expect(error).toBeInstanceOf(DatabaseConnectionError);
    expect(error?.target).toBe("127.0.0.1:55432");
    expect(error?.message).toContain("127.0.0.1:55432");
    expect(error?.message).toContain("DATABASE_URL");
  });

  it("does not mislabel non-connection errors as unreachable database", () => {
    expect(asDatabaseConnectionError({ code: "P2021" }, "postgresql://u:p@127.0.0.1:5432/db")).toBeNull();
  });

  it("treats a missing _prisma_migrations table as empty history", async () => {
    const prisma = {
      $queryRaw: async () => {
        throw { code: "P2010", meta: { code: "42P01" }, message: 'relation "_prisma_migrations" does not exist' };
      },
    } as any;
    const applied = await readAppliedMigrations(prisma);
    expect(applied).toEqual([]);
  });

  it("propagates errors that are not a missing history table", async () => {
    const prisma = {
      $queryRaw: async () => {
        throw { code: "P1001", message: "Can't reach database server at 127.0.0.1:55432" };
      },
    } as any;
    await expect(readAppliedMigrations(prisma)).rejects.toMatchObject({ code: "P1001" });
  });

  it("converts a missing history table into a PendingMigrationsError", async () => {
    const dir = tempDir();
    mkdirSync(join(dir, "prisma", "migrations", "20260101000000_init"), { recursive: true });
    const prisma = {
      $queryRaw: async () => {
        throw { code: "P2010", meta: { code: "42P01" }, message: 'relation "_prisma_migrations" does not exist' };
      },
    } as any;
    await expect(ensureMigrationsCurrent(prisma, { cwd: dir })).rejects.toBeInstanceOf(
      PendingMigrationsError,
    );
    try {
      await ensureMigrationsCurrent(prisma, { cwd: dir });
    } catch (caught) {
      const error = caught as PendingMigrationsError;
      expect(error.pending).toEqual(["20260101000000_init"]);
      expect(error.message).toContain("pnpm --filter api db:migrate");
    }
  });
});
