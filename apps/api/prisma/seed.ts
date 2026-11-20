import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL!, max: 1 }),
});

const CATEGORIES = [
  { name: "Cabelo", slug: "cabelo", icon: "scissors", children: ["Tranças", "Cortes", "Coloração", "Penteados"] },
  { name: "Unhas", slug: "unhas", icon: "nail", children: ["Manicure", "Pedicure", "Gel", "Unhas postiças"] },
  { name: "Beleza", slug: "beleza", icon: "sparkles", children: ["Maquilhagem", "Depilação", "Tratamentos faciais"] },
  { name: "Bem-estar", slug: "bem-estar", icon: "heart", children: ["Massagem", "Terapias", "Yoga"] },
  { name: "Moda", slug: "moda", icon: "shirt", children: ["Estilismo", "Costura"] },
];

const GEO = [
  { type: "country", name: "Angola", latitude: -8.839, longitude: 13.236 },
  { type: "province", name: "Luanda", latitude: -8.839, longitude: 13.236 },
  { type: "municipality", name: "Luanda", latitude: -8.814, longitude: 13.235 },
  { type: "municipality", name: "Talatona", latitude: -8.86, longitude: 13.16 },
  { type: "municipality", name: "Belas", latitude: -8.89, longitude: 13.12 },
  { type: "municipality", name: "Cacuaco", latitude: -8.85, longitude: 13.39 },
  { type: "municipality", name: "Viana", latitude: -8.91, longitude: 13.31 },
  { type: "municipality", name: "Kilamba Kiaxi", latitude: -8.86, longitude: 13.27 },
];

async function main(): Promise<void> {
  for (const category of CATEGORIES) {
    const parent = await prisma.category.upsert({
      where: { slug: category.slug },
      create: { name: category.name, slug: category.slug, icon: category.icon },
      update: {},
    });
    for (const child of category.children) {
      const slug = `${category.slug}-${child.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-")}`;
      await prisma.category.upsert({
        where: { slug },
        create: { name: child, slug, parentId: parent.id },
        update: {},
      });
    }
  }

  for (const location of GEO) {
    await prisma.geoLocation.upsert({
      where: { type_name: { type: location.type, name: location.name } },
      create: location,
      update: {},
    });
  }

  const commissionRule = await prisma.commissionRule.findFirst({ where: { name: "Regra padrão MVP" } });
  if (!commissionRule) {
    await prisma.commissionRule.create({
      data: {
        name: "Regra padrão MVP",
        rate: 0.1,
        platformFeeKz: 1000,
        effectiveFrom: new Date("2026-01-01T00:00:00Z"),
      },
    });
  }

  const admin = await prisma.user.upsert({
    where: { email: "admin@ngalaboba.ao" },
    create: { email: "admin@ngalaboba.ao", fullName: "Administração Ngala boba", role: "admin", isVerified: true },
    update: { role: "admin", isVerified: true },
  });

  const providerUser = await prisma.user.upsert({
    where: { email: "ana@exemplo.ao" },
    create: { email: "ana@exemplo.ao", fullName: "Ana Manuel", role: "provider", isVerified: true, phone: "+244923000111" },
    update: {},
  });
  const provider = await prisma.provider.upsert({
    where: { userId: providerUser.id },
    create: {
      userId: providerUser.id,
      displayName: "Ana Manuel",
      slug: "ana-manuel",
      bio: "Cabeleireira e especialista em tranças com 8 anos de experiência em Luanda.",
      city: "Luanda",
      neighborhood: "Talatona",
      latitude: -8.86,
      longitude: 13.16,
      serviceRadiusKm: 25,
      modalities: ["salon", "home"],
      isVerified: true,
    },
    update: {},
  });
  const cabelo = await prisma.category.findUniqueOrThrow({ where: { slug: "cabelo" } });
  await prisma.providerCategory.upsert({
    where: { providerId_categoryId: { providerId: provider.id, categoryId: cabelo.id } },
    create: { providerId: provider.id, categoryId: cabelo.id },
    update: {},
  });

  const service = await prisma.service.findFirst({ where: { providerId: provider.id, name: "Tranças box braids" } });
  const serviceRecord =
    service ??
    (await prisma.service.create({
      data: {
        providerId: provider.id,
        categoryId: cabelo.id,
        name: "Tranças box braids",
        description: "Tranças box braids com produtos de qualidade. Inclui consulta e finalização.",
        priceKz: 18000,
        durationMinutes: 120,
        modalities: ["salon", "home"],
        travelFeeKz: 2500,
      },
    }));

  if ((await prisma.serviceAddon.count({ where: { serviceId: serviceRecord.id } })) === 0) {
    await prisma.serviceAddon.create({
      data: { serviceId: serviceRecord.id, name: "Hidratação extra", priceKz: 2000, durationMinutes: 15 },
    });
  }

  for (let day = 1; day <= 6; day += 1) {
    await prisma.schedule.upsert({
      where: { providerId_dayOfWeek_startTime: { providerId: provider.id, dayOfWeek: day, startTime: "09:00" } },
      create: { providerId: provider.id, dayOfWeek: day, startTime: "09:00", endTime: "17:00" },
      update: {},
    });
  }

  await prisma.user.upsert({
    where: { email: "cliente@exemplo.ao" },
    create: { email: "cliente@exemplo.ao", fullName: "Joana Silva", role: "customer", isVerified: true },
    update: {},
  });

  console.warn("Seed concluído: categorias, geografia, comissão, admin e dados de demonstração.");
  console.warn("Contas de demonstração: admin@ngalaboba.ao, ana@exemplo.ao, cliente@exemplo.ao (usar OTP com DEV_OTP=true).");
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
