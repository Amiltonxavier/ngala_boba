import "dotenv/config";
// Seed de catálogo (produção) vs. dados de demonstração (desenvolvimento).
// Ver docs/runbook-pilot.md antes de executar num ambiente alvo.
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL!, max: 1 }),
});

const CATEGORIES = [
  {
    name: "Barbearia e cuidados masculinos",
    slug: "barbearia-cuidados-masculinos",
    icon: "scissors",
    children: [
      "Corte clássico",
      "Degradê/fade",
      "Corte freestyle",
      "Corte infantil",
      "Corte à máquina",
      "Barba",
      "Corte e barba",
      "Tratamento capilar masculino",
    ],
  },
  {
    name: "Cabeleireiro, penteados e tranças",
    slug: "cabeleireiro-penteados-trancas",
    icon: "scissors",
    children: [
      "Corte feminino",
      "Corte masculino",
      "Corte infantil",
      "Escova e brushing",
      "Coloração e madeixas",
      "Penteados",
      "Penteados protectores",
      "Box braids",
      "Knotless braids",
      "Twists",
      "Cornrows",
      "Desmanche de tranças",
    ],
  },
  {
    name: "Manicure e pedicure",
    slug: "manicure-pedicure",
    icon: "nail",
    children: [
      "Manicure simples",
      "Manicure com verniz",
      "Verniz gel",
      "Unhas de gel",
      "Unhas acrílicas",
      "Nail art",
      "Pedicure simples",
      "Pedicure com verniz",
      "Remoção de produto",
    ],
  },
  {
    name: "Aplicação e manutenção de perucas",
    slug: "aplicacao-manutencao-perucas",
    icon: "sparkles",
    children: [
      "Aplicação de peruca",
      "Instalação de lace",
      "Personalização de lace",
      "Corte e styling de peruca",
      "Colocação de extensões",
      "Manutenção de extensões",
      "Remoção de peruca ou extensões",
      "Lavagem e tratamento de perucas",
    ],
  },
  {
    name: "Maquilhagem e preparação para eventos",
    slug: "maquilhagem-preparacao-eventos",
    icon: "sparkles",
    children: [
      "Maquilhagem social",
      "Maquilhagem para noivas",
      "Maquilhagem para eventos",
      "Maquilhagem para fotografia",
      "Acompanhamento e retoques",
      "Penteados para eventos",
      "Preparação de noivos",
      "Pacotes de beleza para noivas",
    ],
  },
];

// Categorias das versões anteriores do seed; ficam inactivas para não duplicar o catálogo.
const LEGACY_CATEGORY_SLUGS = ["cabelo", "unhas", "beleza", "bem-estar", "moda"];

const DEMO_PORTFOLIO = [
  {
    imageUrl: "https://picsum.photos/seed/ngala-ana-trancas/800/800",
    caption: "Box braids médias · Talatona",
  },
  {
    imageUrl: "https://picsum.photos/seed/ngala-ana-knotless/800/800",
    caption: "Knotless braids e finalização",
  },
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

async function seedCatalog(): Promise<void> {
  for (const category of CATEGORIES) {
    const parent = await prisma.category.upsert({
      where: { slug: category.slug },
      create: { name: category.name, slug: category.slug, icon: category.icon },
      update: {},
    });
    for (const child of category.children) {
      const slug = `${category.slug}-${child.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "")}`;
      await prisma.category.upsert({
        where: { slug },
        create: { name: child, slug, parentId: parent.id },
        update: { name: child, parentId: parent.id, isActive: true },
      });
    }
  }

  const legacyParents = await prisma.category.findMany({
    where: { slug: { in: LEGACY_CATEGORY_SLUGS } },
    select: { id: true },
  });
  if (legacyParents.length > 0) {
    const legacyParentIds = legacyParents.map((category) => category.id);
    await prisma.category.updateMany({
      where: { parentId: { in: legacyParentIds } },
      data: { isActive: false },
    });
    await prisma.category.updateMany({
      where: { id: { in: legacyParentIds } },
      data: { isActive: false },
    });
  }

  for (const location of GEO) {
    await prisma.geoLocation.upsert({
      where: { type_name: { type: location.type, name: location.name } },
      create: location,
      update: {},
    });
  }
}

async function seedDemo(): Promise<void> {
  const admin = await prisma.user.upsert({
    where: { email: "admin@ngalaboba.ao" },
    create: {
      email: "admin@ngalaboba.ao",
      fullName: "Administração Ngala boba",
      role: "admin",
      isVerified: true,
      phone: "+244923000222",
    },
    update: { role: "admin", isVerified: true, phone: "+244923000222" },
  });

  const providerUser = await prisma.user.upsert({
    where: { email: "ana@exemplo.ao" },
    create: { email: "ana@exemplo.ao", fullName: "Ana Manuel", role: "provider", isVerified: true, phone: "+244923000111" },
    update: { phone: "+244923000111" },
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
      modalities: ["salon"],
      photoUrl: "https://picsum.photos/seed/ngala-ana-perfil/800/800",
      isVerified: true,
    },
    update: {
      modalities: ["salon"],
      photoUrl: "https://picsum.photos/seed/ngala-ana-perfil/800/800",
      isVerified: true,
    },
  });
  const cabelo = await prisma.category.findUniqueOrThrow({ where: { slug: "cabeleireiro-penteados-trancas" } });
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
        modalities: ["salon"],
        travelFeeKz: 0,
      },
    }));
  if (serviceRecord.categoryId !== cabelo.id) {
    await prisma.service.update({ where: { id: serviceRecord.id }, data: { categoryId: cabelo.id } });
  }

  for (const item of DEMO_PORTFOLIO) {
    const existingItem = await prisma.providerPortfolio.findFirst({
      where: { providerId: provider.id, caption: item.caption },
    });
    if (!existingItem) {
      await prisma.providerPortfolio.create({ data: { providerId: provider.id, ...item } });
    }
  }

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
    create: {
      email: "cliente@exemplo.ao",
      fullName: "Joana Silva",
      role: "customer",
      isVerified: true,
      phone: "+244923000333",
    },
    update: { phone: "+244923000333" },
  });
}

/**
 * Demo accounts and example catalog are for development and tests only.
 * They are skipped in production unless SEED_DEMO=true is set explicitly.
 */
function demoSeedEnabled(): boolean {
  if (process.env.SEED_DEMO === "true") return true;
  if (process.env.SEED_DEMO === "false") return false;
  return process.env.NODE_ENV !== "production";
}

async function main(): Promise<void> {
  await seedCatalog();
  console.warn("Seed de catálogo concluído: categorias do MVP e geografia.");

  if (!demoSeedEnabled()) {
    console.warn("Dados de demonstração ignorados (SEED_DEMO=false ou NODE_ENV=production).");
    return;
  }

  await seedDemo();
  console.warn("Dados de demonstração criados: admin@ngalaboba.ao, ana@exemplo.ao e cliente@exemplo.ao.");
  console.warn("Estas contas não podem existir num ambiente de piloto ou produção; ver docs/runbook-pilot.md.");
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
