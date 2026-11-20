import { mkdirSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { PGLiteSocketServer } from "@electric-sql/pglite-socket";

mkdirSync(".data", { recursive: true });
const db = await PGlite.create(".data/postgres");
const server = new PGLiteSocketServer({ db, port: Number(process.env.DB_PORT ?? 55432), host: "127.0.0.1" });
await server.start();
console.info("Postgres embebido disponível em 127.0.0.1:55432");

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, async () => {
    await server.stop();
    await db.close();
    process.exit(0);
  });
}
