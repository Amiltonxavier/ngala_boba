// Verifica se o seed de desenvolvimento encheu todas as tabelas do MVP.
// Uso: node apps/api/scripts/verify-seed-coverage.mjs
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";
import pg from "pg";

dotenv.config({ path: fileURLToPath(new URL("../.env", import.meta.url)) });

// Fora do MVP por decisão da T01: Organization, Branch, OrganizationMember,
// CommissionRule, CommissionRecord.
const MVP_TABLES = [
  "User",
  "UserProfile",
  "Session",
  "VerificationCode",
  "Role",
  "Permission",
  "RolePermission",
  "GeoLocation",
  "Provider",
  "ProviderCategory",
  "ProviderPortfolio",
  "ProviderVerification",
  "ProviderLocation",
  "Category",
  "Service",
  "ServiceAddon",
  "Schedule",
  "ScheduleException",
  "TimeBlock",
  "Booking",
  "BookingItem",
  "BookingStatusHistory",
  "ServiceRequest",
  "ServiceRequestImage",
  "MatchCandidate",
  "Proposal",
  "PaymentMethod",
  "Payment",
  "Review",
  "Notification",
  "NotificationDelivery",
  "SupportTicket",
  "ShareLink",
  "AuditLog",
  "OutboxEvent",
  "ProcessedEvent",
  "IdempotencyRecord",
  "File",
];

const connectionString = process.env.DATABASE_URL;
if (!connectionString) throw new Error("DATABASE_URL não definido (apps/api/.env ou variável de ambiente).");
const client = new pg.Client({ connectionString });
await client.connect();

const empty = [];
for (const table of MVP_TABLES) {
  const { rows } = await client.query(`SELECT count(*)::int AS n FROM "${table}"`);
  const count = rows[0].n;
  console.log(`${table} ${count}`);
  if (count === 0) empty.push(table);
}
// Colunas sem relação no schema (logo sem FK imposta pela base) mas ligadas pelo seed.
const { rows: orphanRows } = await client.query(`
  SELECT
    (SELECT count(*)::int FROM "ShareLink" l WHERE l."kind" = 'provider' AND NOT EXISTS (SELECT 1 FROM "Provider" p WHERE p.id = l."targetId")) +
    (SELECT count(*)::int FROM "ShareLink" l WHERE l."kind" = 'request' AND NOT EXISTS (SELECT 1 FROM "ServiceRequest" r WHERE r.id = l."targetId")) +
    (SELECT count(*)::int FROM "ScheduleException" s WHERE NOT EXISTS (SELECT 1 FROM "Provider" p WHERE p.id = s."providerId")) +
    (SELECT count(*)::int FROM "File" f WHERE f."uploadedBy" IS NOT NULL AND NOT EXISTS (SELECT 1 FROM "User" u WHERE u.id = f."uploadedBy")) +
    (SELECT count(*)::int FROM "IdempotencyRecord" i WHERE i."userId" IS NOT NULL AND NOT EXISTS (SELECT 1 FROM "User" u WHERE u.id = i."userId")) +
    (SELECT count(*)::int FROM "OutboxEvent" o WHERE o."aggregateType" = 'Booking' AND NOT EXISTS (SELECT 1 FROM "Booking" b WHERE b.id::text = o."aggregateId")) +
    (SELECT count(*)::int FROM "OutboxEvent" o WHERE o."aggregateType" = 'ServiceRequest' AND NOT EXISTS (SELECT 1 FROM "ServiceRequest" r WHERE r.id::text = o."aggregateId")) AS orphans
`);
const { rows: privacyRows } = await client.query(`
  SELECT count(*)::int AS n FROM "UserProfile"
  WHERE ("city" IS NOT NULL OR "neighborhood" IS NOT NULL) AND "locationConsentAt" IS NULL
`);
await client.end();
const orphans = orphanRows[0].orphans;
const noConsent = privacyRows[0].n;
console.log(`Referencias sem FK ${orphans}`);
console.log(`Perfis com zona sem consentimento ${noConsent}`);

if (empty.length > 0 || orphans > 0 || noConsent > 0) {
  if (empty.length > 0) console.error(`FAIL: ${empty.length} tabela(s) MVP vazia(s): ${empty.join(", ")}`);
  if (orphans > 0) console.error(`FAIL: ${orphans} referencia(s) sem FK`);
  if (noConsent > 0) console.error(`FAIL: ${noConsent} perfil(is) com zona guardada sem consentimento`);
  process.exitCode = 1;
} else {
  console.log(`PASS: ${MVP_TABLES.length} tabelas MVP com dados, referencias validas e consentimento preservado.`);
}
