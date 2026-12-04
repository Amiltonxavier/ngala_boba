import "dotenv/config";
import { Client } from "pg";

// `prisma db push` cannot create the `geography` type declared by the
// Unsupported columns until PostGIS exists in the target database.
const client = new Client({ connectionString: process.env.DATABASE_URL });
await client.connect();
await client.query("CREATE EXTENSION IF NOT EXISTS postgis");
await client.end();
console.info("Extensão PostGIS disponível.");
