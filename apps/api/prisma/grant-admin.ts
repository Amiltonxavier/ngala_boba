import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";

/**
 * Promotes an existing account to administrator without creating demo data.
 * The account must sign in once by OTP first, so ownership of the e-mail is
 * proven before it receives administrative permissions.
 *
 * Usage:
 *   ADMIN_EMAIL=operacao@exemplo.ao pnpm --filter api admin:grant
 */
const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL!, max: 1 }),
});

async function main(): Promise<void> {
  const email = process.env.ADMIN_EMAIL?.trim();
  if (!email) {
    throw new Error("Defina ADMIN_EMAIL com o e-mail da conta que será administradora.");
  }

  const user = await prisma.user.findFirst({
    where: { email: { equals: email, mode: "insensitive" } },
    select: { id: true, email: true, role: true, isVerified: true },
  });
  if (!user) {
    throw new Error(
      `Não existe conta com o e-mail ${email}. Registe-a pela app (OTP) e repita o comando.`,
    );
  }

  if (user.role === "admin" && user.isVerified) {
    console.warn(`${user.email} já é administrador; nada a alterar.`);
    return;
  }

  await prisma.$transaction([
    prisma.user.update({
      where: { id: user.id },
      data: { role: "admin", isVerified: true },
    }),
    prisma.auditLog.create({
      data: {
        action: "admin.granted",
        entityType: "User",
        entityId: user.id,
        metadata: { email: user.email, previousRole: user.role, source: "admin:grant" },
      },
    }),
  ]);

  console.warn(`${user.email} passou a administrador (era ${user.role}).`);
}

main()
  .catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
