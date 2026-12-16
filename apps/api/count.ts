import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "./src/generated/prisma/client";
import { env } from "./src/config/env";
const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: env.DATABASE_URL, max: 1 }) });
async function main() {
  const models = Object.keys(prisma).filter(k => !k.startsWith('$') && !k.startsWith('_'));
  for (const m of models) {
    try {
      const c = await (prisma as any)[m].count();
      console.log(m, c);
    } catch {}
  }
  await prisma.$disconnect();
}
main();
