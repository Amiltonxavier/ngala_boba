import "dotenv/config";
// Seed de catálogo (produção) vs. dados de demonstração (desenvolvimento).
// Ver docs/runbook-pilot.md antes de executar num ambiente alvo.
import { createHash } from "node:crypto";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { seedDemoVolume } from "./seed-demo-volume";
import { categoryPhotoForSlug, documentPhoto, portraitPhoto } from "./seed-images";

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

const DEMO_PROVIDERS = [
  {
    email: "ana@exemplo.ao",
    fullName: "Ana Manuel",
    phone: "+244923000111",
    displayName: "Ana Manuel",
    slug: "ana-manuel",
    bio: "Cabeleireira e especialista em tranças com 8 anos de experiência em Luanda.",
    neighborhood: "Talatona",
    latitude: -8.9154,
    longitude: 13.1839,
    photoSeed: "ngala-ana-perfil",
    categorySlug: "cabeleireiro-penteados-trancas",
    services: [
      {
        name: "Tranças box braids",
        description: "Tranças box braids com produtos de qualidade. Inclui consulta e finalização.",
        priceKz: 18000,
        durationMinutes: 120,
        addons: [{ name: "Hidratação extra", priceKz: 2000, durationMinutes: 15 }],
      },
      {
        name: "Knotless braids",
        description: "Tranças knotless sem nós, com acabamento natural e duração prolongada.",
        priceKz: 22000,
        durationMinutes: 150,
        addons: [],
      },
    ],
    portfolio: [
      { seed: "ngala-ana-trancas", caption: "Box braids médias · Talatona" },
      { seed: "ngala-ana-knotless", caption: "Knotless braids e finalização" },
    ],
  },
  {
    email: "mario@exemplo.ao",
    fullName: "Mário Kiala",
    phone: "+244923000112",
    displayName: "Mário Kiala",
    slug: "mario-kiala",
    bio: "Barbeiro em Viana, especializado em cortes clássicos, degradê e barba.",
    neighborhood: "Viana",
    latitude: -8.904,
    longitude: 13.371,
    photoSeed: "ngala-mario-perfil",
    categorySlug: "barbearia-cuidados-masculinos",
    services: [
      {
        name: "Corte clássico",
        description: "Corte masculino à tesoura com acabamento e lavagem.",
        priceKz: 3500,
        durationMinutes: 40,
        addons: [],
      },
      {
        name: "Corte e barba",
        description: "Corte masculino com desenho e barba aparada.",
        priceKz: 6000,
        durationMinutes: 60,
        addons: [],
      },
    ],
    portfolio: [
      { seed: "ngala-mario-fade", caption: "Degradê com desenho · Viana" },
      { seed: "ngala-mario-barba", caption: "Corte e barba" },
    ],
  },
  {
    email: "teresa@exemplo.ao",
    fullName: "Teresa Nzinga",
    phone: "+244923000113",
    displayName: "Teresa Nzinga",
    slug: "teresa-nzinga",
    bio: "Manicure e pedicure em Kilamba Kiaxi, com foco em verniz gel e nail art.",
    neighborhood: "Kilamba Kiaxi",
    latitude: -8.923,
    longitude: 13.266,
    photoSeed: "ngala-teresa-perfil",
    categorySlug: "manicure-pedicure",
    services: [
      {
        name: "Verniz gel",
        description: "Manicure com verniz gel de longa duração e cutículas tratadas.",
        priceKz: 8000,
        durationMinutes: 60,
        addons: [],
      },
      {
        name: "Manicure simples",
        description: "Manicure com lixa, cutículas e verniz tradicional.",
        priceKz: 4000,
        durationMinutes: 40,
        addons: [],
      },
    ],
    portfolio: [
      { seed: "ngala-teresa-gel", caption: "Verniz gel nude · Kilamba Kiaxi" },
      { seed: "ngala-teresa-nailart", caption: "Nail art minimalista" },
    ],
  },
  {
    email: "lucia@exemplo.ao",
    fullName: "Lúcia Fernandes",
    phone: "+244923000114",
    displayName: "Lúcia Fernandes",
    slug: "lucia-fernandes",
    bio: "Especialista em perucas e lace, com aplicação e manutenção em Belas.",
    neighborhood: "Belas",
    latitude: -8.89,
    longitude: 13.12,
    photoSeed: "ngala-lucia-perfil",
    categorySlug: "aplicacao-manutencao-perucas",
    services: [
      {
        name: "Instalação de lace",
        description: "Instalação de lace com personalização da linha frontal e acabamento.",
        priceKz: 45000,
        durationMinutes: 150,
        addons: [],
      },
      {
        name: "Manutenção de perucas",
        description: "Lavagem, hidratação e reposicionamento de peruca.",
        priceKz: 12000,
        durationMinutes: 60,
        addons: [],
      },
    ],
    portfolio: [
      { seed: "ngala-lucia-lace", caption: "Lace instalada · Belas" },
      { seed: "ngala-lucia-peruca", caption: "Manutenção e styling de peruca" },
    ],
  },
  {
    email: "paulo@exemplo.ao",
    fullName: "Paulo Mateus",
    phone: "+244923000115",
    displayName: "Paulo Mateus",
    slug: "paulo-mateus",
    bio: "Maquilhador profissional para eventos, noivas e fotografia em Luanda.",
    neighborhood: "Luanda",
    latitude: -8.828,
    longitude: 13.232,
    photoSeed: "ngala-paulo-perfil",
    categorySlug: "maquilhagem-preparacao-eventos",
    services: [
      {
        name: "Maquilhagem social",
        description: "Maquilhagem social com preparação de pele e acabamento duradouro.",
        priceKz: 15000,
        durationMinutes: 90,
        addons: [],
      },
      {
        name: "Maquilhagem para noivas",
        description: "Maquilhagem de noiva com teste prévio e retoques no dia.",
        priceKz: 35000,
        durationMinutes: 120,
        addons: [],
      },
    ],
    portfolio: [
      { seed: "ngala-paulo-social", caption: "Maquilhagem social · Maianga" },
      { seed: "ngala-paulo-noiva", caption: "Maquilhagem de noiva" },
    ],
  },
] as const;

const DEMO_REQUESTS = [
  {
    title: "Maquilhagem para evento",
    description: "Preciso de maquilhagem para um jantar de empresa no sábado, com acabamento natural.",
    categorySlug: "maquilhagem-preparacao-eventos",
    offsetDays: 7,
    neighborhood: "Maianga",
    status: "open",
  },
  {
    title: "Tranças para casamento",
    description: "Preciso de tranças box braids para um casamento, com duração para o dia inteiro.",
    categorySlug: "cabeleireiro-penteados-trancas",
    offsetDays: 2,
    neighborhood: "Talatona",
    status: "closed",
  },
  {
    title: "Manicure para viagem",
    description: "Procuro manicure simples antes de uma viagem, em Viana.",
    categorySlug: "manicure-pedicure",
    offsetDays: 9,
    neighborhood: "Viana",
    status: "open",
  },
  {
    title: "Box braids para o trabalho",
    description: "Quero box braids discretas para começar um trabalho novo, em Talatona.",
    categorySlug: "cabeleireiro-penteados-trancas",
    offsetDays: 4,
    neighborhood: "Talatona",
    status: "open",
  },
] as const;

const DAY_MS = 24 * 60 * 60 * 1000;

const at = (offsetDays: number, hour: number, minute = 0): Date => {
  const date = new Date();
  date.setHours(hour, minute, 0, 0);
  date.setDate(date.getDate() + offsetDays);
  return date;
};

const portrait = (seed: string): string => portraitPhoto(seed, 800);

const hash = (value: string): string => createHash("sha256").update(value).digest("hex");

async function ensureUser(input: { email: string; fullName: string; phone: string; role: string }) {
  return prisma.user.upsert({
    where: { email: input.email },
    create: { ...input, isVerified: true },
    update: { fullName: input.fullName, phone: input.phone, role: input.role, isVerified: true },
  });
}

async function ensureProvider(userId: string, input: (typeof DEMO_PROVIDERS)[number]) {
  const data = {
    displayName: input.displayName,
    slug: input.slug,
    bio: input.bio,
    city: "Luanda",
    neighborhood: input.neighborhood,
    latitude: input.latitude,
    longitude: input.longitude,
    serviceRadiusKm: 25,
    modalities: ["salon"],
    photoUrl: portrait(input.photoSeed),
    isVerified: true,
  };
  return prisma.provider.upsert({
    where: { userId },
    create: { userId, ...data },
    update: data,
  });
}

async function ensureService(
  providerId: string,
  categoryId: string,
  categorySlug: string,
  input: { name: string; description: string; priceKz: number; durationMinutes: number },
) {
  const existing = await prisma.service.findFirst({ where: { providerId, name: input.name } });
  const data = {
    providerId,
    categoryId,
    name: input.name,
    description: input.description,
    priceKz: input.priceKz,
    durationMinutes: input.durationMinutes,
    modalities: ["salon"],
    photos: [categoryPhotoForSlug(categorySlug, 0, 800), categoryPhotoForSlug(categorySlug, 1, 800)],
    travelFeeKz: 0,
    isActive: true,
  };
  return existing
    ? prisma.service.update({ where: { id: existing.id }, data })
    : prisma.service.create({ data });
}

async function ensureDemoActivity(
  customerId: string,
  providers: Map<string, { id: string; userId: string; displayName: string }>,
  categories: Map<string, string>,
  services: Map<string, { id: string; name: string; priceKz: number; durationMinutes: number }>,
) {
  const requestIds = new Map<string, string>();

  for (const request of DEMO_REQUESTS) {
    const categoryId = categories.get(request.categorySlug);
    if (!categoryId) throw new Error(`Categoria em falta: ${request.categorySlug}`);
    const existing = await prisma.serviceRequest.findFirst({ where: { customerId, title: request.title } });
    const data = {
      customerId,
      categoryId,
      title: request.title,
      description: request.description,
      modality: "salon",
      desiredDate: at(request.offsetDays, 12),
      city: "Luanda",
      neighborhood: request.neighborhood,
      status: request.status,
    };
    const record = existing
      ? await prisma.serviceRequest.update({ where: { id: existing.id }, data })
      : await prisma.serviceRequest.create({ data });
    requestIds.set(record.title, record.id);

    if (record.status === "open") {
      const providersForCategory = await prisma.providerCategory.findMany({
        where: { categoryId },
        select: { providerId: true },
      });
      for (const candidate of providersForCategory) {
        await prisma.matchCandidate.upsert({
          where: { requestId_providerId: { requestId: record.id, providerId: candidate.providerId } },
          create: { requestId: record.id, providerId: candidate.providerId, score: 80, notifiedAt: new Date() },
          update: { score: 80 },
        });
      }
    }
  }

  const bookings = [
    {
      reference: "NB-DEMO0001",
      providerSlug: "ana-manuel",
      serviceName: "Tranças box braids",
      addonName: "Hidratação extra",
      status: "confirmed",
      offsetDays: 2,
      hour: 10,
      createdOffsetDays: -3,
      history: [{ fromStatus: "pending", toStatus: "confirmed", note: "Pagamento confirmado pelo cliente." }],
      payment: { method: "multicaixa_express", status: "paid", reference: "PAY-DEMO-0001", paidOffsetDays: -1 },
    },
    {
      reference: "NB-DEMO0002",
      providerSlug: "teresa-nzinga",
      serviceName: "Verniz gel",
      addonName: null,
      status: "pending",
      offsetDays: 5,
      hour: 14,
      createdOffsetDays: -1,
      history: [{ fromStatus: null, toStatus: "pending", note: "Reserva criada pelo cliente." }],
      payment: { method: "cash", status: "pending", reference: "PAY-DEMO-0002", paidOffsetDays: null },
    },
    {
      reference: "NB-DEMO0003",
      providerSlug: "lucia-fernandes",
      serviceName: "Instalação de lace",
      addonName: null,
      status: "completed",
      offsetDays: -12,
      hour: 9,
      createdOffsetDays: -15,
      completedOffsetDays: -12,
      history: [
        { fromStatus: "pending", toStatus: "confirmed", note: "Reserva confirmada." },
        { fromStatus: "confirmed", toStatus: "completed", note: "Serviço concluído." },
      ],
      payment: { method: "multicaixa_express", status: "paid", reference: "PAY-DEMO-0003", paidOffsetDays: -15 },
      review: { rating: 5, comment: "Trabalho impecável e muito pontual. Recomendo." },
    },
    {
      reference: "NB-DEMO0004",
      providerSlug: "mario-kiala",
      serviceName: "Corte clássico",
      addonName: null,
      status: "cancelled",
      offsetDays: -4,
      hour: 16,
      createdOffsetDays: -6,
      cancelledOffsetDays: -5,
      history: [{ fromStatus: "pending", toStatus: "cancelled", note: "Cancelada pelo cliente." }],
      payment: null,
    },
  ] as const;

  const bookingByReference = new Map<string, { id: string; totalKz: number; providerId: string; providerName: string }>();

  for (const booking of bookings) {
    const provider = providers.get(booking.providerSlug);
    const service = services.get(`${booking.providerSlug}::${booking.serviceName}`);
    if (!provider) throw new Error(`Profissional em falta: ${booking.providerSlug}`);
    if (!service) throw new Error(`Serviço em falta: ${booking.serviceName}`);
    const addon = booking.addonName
      ? await prisma.serviceAddon.findFirst({ where: { serviceId: service.id, name: booking.addonName } })
      : null;
    if (booking.addonName && !addon) throw new Error(`Extra em falta: ${booking.addonName}`);

    const startsAt = at(booking.offsetDays, booking.hour);
    const endsAt = new Date(startsAt.getTime() + service.durationMinutes * 60_000);
    const addonTotalKz = addon ? Number(addon.priceKz) : 0;
    const totalKz = service.priceKz + addonTotalKz;

    const existing = await prisma.booking.findUnique({ where: { reference: booking.reference } });
    if (!existing) {
      const created = await prisma.booking.create({
        data: {
          reference: booking.reference,
          customerId,
          providerId: provider.id,
          serviceId: service.id,
          status: booking.status,
          startsAt,
          endsAt,
          modality: "salon",
          servicePriceKz: service.priceKz,
          addonTotalKz,
          travelKz: 0,
          commissionRate: 0,
          commissionKz: 0,
          platformFeeKz: 0,
          totalKz,
          providerPayoutKz: totalKz,
          createdAt: at(booking.createdOffsetDays, 12),
          completedAt: "completedOffsetDays" in booking ? at(booking.completedOffsetDays, 11, 30) : null,
          cancelledAt: "cancelledOffsetDays" in booking ? at(booking.cancelledOffsetDays, 9) : null,
          items: {
            create: [
              {
                name: service.name,
                priceKz: service.priceKz,
                durationMinutes: service.durationMinutes,
                isAddon: false,
              },
              ...(addon ? [{ name: addon.name, priceKz: addon.priceKz, durationMinutes: addon.durationMinutes, isAddon: true }] : []),
            ],
          },
          history: {
            create: booking.history.map((entry, index) => ({
              fromStatus: entry.fromStatus,
              toStatus: entry.toStatus,
              note: entry.note,
              createdAt: at(booking.createdOffsetDays, 12, index),
            })),
          },
        },
      });
      if (booking.payment) {
        await prisma.payment.create({
          data: {
            bookingId: created.id,
            method: booking.payment.method,
            amountKz: totalKz,
            status: booking.payment.status,
            reference: booking.payment.reference,
            paidAt: booking.payment.paidOffsetDays === null ? null : at(booking.payment.paidOffsetDays, 11),
            createdAt: at(booking.createdOffsetDays, 12),
          },
        });
      }
      if ("review" in booking && booking.review) {
        await prisma.review.create({
          data: {
            bookingId: created.id,
            customerId,
            providerId: provider.id,
            rating: booking.review.rating,
            comment: booking.review.comment,
            createdAt: at(booking.completedOffsetDays, 12),
          },
        });
      }
    }

    const record = existing ?? (await prisma.booking.findUniqueOrThrow({ where: { reference: booking.reference } }));
    bookingByReference.set(booking.reference, {
      id: record.id,
      totalKz,
      providerId: provider.id,
      providerName: provider.displayName,
    });
  }

  const proposalData = [
    {
      requestTitle: "Maquilhagem para evento",
      providerSlug: "paulo-mateus",
      priceKz: 15000,
      message: "Faço a maquilhagem no local, com preparação de pele e retoques até ao fim do evento.",
      startTime: "15:00",
      durationMinutes: 90,
      status: "pending",
      bookingReference: null,
    },
    {
      requestTitle: "Tranças para casamento",
      providerSlug: "ana-manuel",
      priceKz: 18000,
      message: "Consigo fazer as box braids no dia indicado, no meu espaço em Talatona.",
      startTime: "10:00",
      durationMinutes: 120,
      status: "accepted",
      bookingReference: "NB-DEMO0001",
    },
  ] as const;

  for (const proposal of proposalData) {
    const requestId = requestIds.get(proposal.requestTitle);
    const provider = providers.get(proposal.providerSlug);
    if (!requestId) throw new Error(`Pedido em falta: ${proposal.requestTitle}`);
    if (!provider) throw new Error(`Profissional em falta: ${proposal.providerSlug}`);
    const bookingId = proposal.bookingReference ? bookingByReference.get(proposal.bookingReference)?.id : null;
    const data = {
      requestId,
      providerId: provider.id,
      bookingId,
      priceKz: proposal.priceKz,
      travelKz: 0,
      message: proposal.message,
      validUntil: at(5, 23, 59),
      startTime: proposal.startTime,
      durationMinutes: proposal.durationMinutes,
      status: proposal.status,
    };
    const existing = await prisma.proposal.findFirst({ where: { requestId, providerId: provider.id } });
    if (existing) await prisma.proposal.update({ where: { id: existing.id }, data });
    else await prisma.proposal.create({ data });
  }

  const confirmed = bookingByReference.get("NB-DEMO0001");
  const completed = bookingByReference.get("NB-DEMO0003");
  const pending = bookingByReference.get("NB-DEMO0002");
  const cancelled = bookingByReference.get("NB-DEMO0004");

  const notifications = [
    {
      dedupeKey: "demo:notification:booking-confirmed",
      email: "cliente@exemplo.ao",
      type: "booking",
      title: "Reserva confirmada",
      body: "A Ana Manuel confirmou a reserva NB-DEMO0001 para tranças box braids.",
      data: { bookingId: confirmed?.id, reference: "NB-DEMO0001" },
    },
    {
      dedupeKey: "demo:notification:proposal-received",
      email: "cliente@exemplo.ao",
      type: "proposal",
      title: "Nova proposta recebida",
      body: "Recebeste uma proposta de 15 000 Kz para “Maquilhagem para evento”.",
      data: { requestId: requestIds.get("Maquilhagem para evento") },
    },
    {
      dedupeKey: "demo:notification:proposal-accepted",
      email: "ana@exemplo.ao",
      type: "request",
      title: "Proposta aceite",
      body: "A Joana Silva aceitou a tua proposta para “Tranças para casamento”.",
      data: { requestId: requestIds.get("Tranças para casamento"), bookingId: confirmed?.id },
    },
    {
      dedupeKey: "demo:notification:booking-pending",
      email: "teresa@exemplo.ao",
      type: "booking",
      title: "Novo pedido de reserva",
      body: "A Joana Silva pediu verniz gel para os próximos dias.",
      data: { bookingId: pending?.id, reference: "NB-DEMO0002" },
    },
    {
      dedupeKey: "demo:notification:booking-cancelled",
      email: "mario@exemplo.ao",
      type: "booking",
      title: "Reserva cancelada",
      body: "A reserva NB-DEMO0004 foi cancelada pelo cliente.",
      data: { bookingId: cancelled?.id, reference: "NB-DEMO0004" },
    },
    {
      dedupeKey: "demo:notification:review-received",
      email: "lucia@exemplo.ao",
      type: "review",
      title: "Nova avaliação",
      body: "Recebeste uma avaliação de 5 estrelas pelo serviço de instalação de lace.",
      data: { bookingId: completed?.id, rating: 5 },
    },
    {
      dedupeKey: "demo:notification:support-open",
      email: "admin@ngalaboba.ao",
      type: "support",
      title: "Nova denúncia",
      body: "A Joana Silva registou uma denúncia de atraso no atendimento.",
      data: { subject: "Atraso no atendimento" },
    },
  ] as const;

  for (const notification of notifications) {
    const user = await prisma.user.findUniqueOrThrow({ where: { email: notification.email } });
    await prisma.notification.upsert({
      where: { dedupeKey: notification.dedupeKey },
      create: {
        dedupeKey: notification.dedupeKey,
        userId: user.id,
        type: notification.type,
        title: notification.title,
        body: notification.body,
        data: notification.data,
      },
      update: { type: notification.type, title: notification.title, body: notification.body, data: notification.data },
    });
  }

  const tickets = [
    {
      subject: "Atraso no atendimento",
      description: "A profissional chegou 45 minutos atrasada e não avisou previamente.",
      status: "open",
      resolutionNote: null,
      resolvedAt: null,
    },
    {
      subject: "Cobrança diferente do combinado",
      description: "Foi cobrado um valor superior ao acordado na proposta.",
      status: "resolved",
      resolutionNote: "Valor confirmado com o profissional e diferença devolvida ao cliente.",
      resolvedAt: at(-2, 10),
    },
  ] as const;

  for (const ticket of tickets) {
    const existing = await prisma.supportTicket.findFirst({ where: { userId: customerId, subject: ticket.subject } });
    if (existing) {
      await prisma.supportTicket.update({
        where: { id: existing.id },
        data: { status: ticket.status, resolutionNote: ticket.resolutionNote, resolvedAt: ticket.resolvedAt },
      });
    } else {
      await prisma.supportTicket.create({ data: { userId: customerId, ...ticket } });
    }
  }
}

const GEO = [
  { type: "country", name: "Angola", latitude: -8.839, longitude: 13.236 },
  { type: "province", name: "Luanda", latitude: -8.839, longitude: 13.236 },
  { type: "municipality", name: "Luanda", latitude: -8.814, longitude: 13.235 },
  { type: "municipality", name: "Talatona", latitude: -8.9154, longitude: 13.1839 },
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
      update: { latitude: location.latitude, longitude: location.longitude },
    });
  }
}

async function seedDemo(): Promise<void> {
  const admin = await ensureUser({
    email: "admin@ngalaboba.ao",
    fullName: "Administração Ngala boba",
    phone: "+244923000222",
    role: "admin",
  });
  const customer = await ensureUser({
    email: "cliente@exemplo.ao",
    fullName: "Joana Silva",
    phone: "+244923000333",
    role: "customer",
  });

  const categories = new Map<string, string>();
  for (const category of CATEGORIES) {
    const record = await prisma.category.findUniqueOrThrow({ where: { slug: category.slug } });
    categories.set(category.slug, record.id);
  }

  const providers = new Map<string, { id: string; userId: string; displayName: string }>();
  const services = new Map<string, { id: string; name: string; priceKz: number; durationMinutes: number }>();

  for (const input of DEMO_PROVIDERS) {
    const categoryId = categories.get(input.categorySlug);
    if (!categoryId) throw new Error(`Categoria em falta: ${input.categorySlug}`);
    const user = await ensureUser({
      email: input.email,
      fullName: input.fullName,
      phone: input.phone,
      role: "provider",
    });
    const provider = await ensureProvider(user.id, input);
    providers.set(input.slug, { id: provider.id, userId: user.id, displayName: provider.displayName });
    await prisma.providerCategory.upsert({
      where: { providerId_categoryId: { providerId: provider.id, categoryId } },
      create: { providerId: provider.id, categoryId },
      update: {},
    });

    for (const item of input.services) {
      const service = await ensureService(provider.id, categoryId, input.categorySlug, item);
      services.set(`${input.slug}::${item.name}`, {
        id: service.id,
        name: service.name,
        priceKz: Number(service.priceKz),
        durationMinutes: service.durationMinutes,
      });
      for (const addon of item.addons) {
        const existing = await prisma.serviceAddon.findFirst({
          where: { serviceId: service.id, name: addon.name },
        });
        if (existing) {
          await prisma.serviceAddon.update({ where: { id: existing.id }, data: addon });
        } else {
          await prisma.serviceAddon.create({ data: { serviceId: service.id, ...addon } });
        }
      }
    }

    for (const [slot, item] of input.portfolio.entries()) {
      const existing = await prisma.providerPortfolio.findFirst({
        where: { providerId: provider.id, caption: item.caption },
      });
            const imageUrl = categoryPhotoForSlug(input.categorySlug, slot, 800);
      if (existing) {
        await prisma.providerPortfolio.update({
          where: { id: existing.id },
          data: { imageUrl },
        });
      } else {
        await prisma.providerPortfolio.create({
          data: { providerId: provider.id, imageUrl, caption: item.caption },
        });
      }
    }

    const verification = await prisma.providerVerification.findFirst({
      where: { providerId: provider.id, documentType: "bi" },
    });
    if (!verification) {
      await prisma.providerVerification.create({
        data: {
          providerId: provider.id,
          documentType: "bi",
          documentUrl: documentPhoto("ngala-documento"),
          status: "approved",
          reviewedBy: admin.id,
          reviewedAt: new Date(),
        },
      });
    } else {
      await prisma.providerVerification.update({
        where: { id: verification.id },
        data: { documentUrl: documentPhoto("ngala-documento") },
      });
    }

    for (let day = 1; day <= 6; day += 1) {
      await prisma.schedule.upsert({
        where: { providerId_dayOfWeek_startTime: { providerId: provider.id, dayOfWeek: day, startTime: "09:00" } },
        create: { providerId: provider.id, dayOfWeek: day, startTime: "09:00", endTime: "17:00" },
        update: {},
      });
    }
  }

  await ensureDemoActivity(customer.id, providers, categories, services);
  await seedFullMvp();
  await seedDemoVolume(prisma);
}

/** Povoa as tabelas do MVP que os fluxos de demonstração não criam sozinhos. */
async function seedFullMvp(): Promise<void> {
  const admin = await prisma.user.findUniqueOrThrow({ where: { email: "admin@ngalaboba.ao" } });
  const customer = await prisma.user.findUniqueOrThrow({ where: { email: "cliente@exemplo.ao" } });
  const demoEmails = new Set([admin.email, customer.email, ...DEMO_PROVIDERS.map((provider) => provider.email)]);
  const allUsers = (await prisma.user.findMany()).filter((user) => demoEmails.has(user.email));
  const providers = await prisma.provider.findMany({ orderBy: { slug: "asc" } });

  for (const user of allUsers) {
    // Sem localização guardada: o consentimento é pedido na primeira entrada (T45).
    if (!(await prisma.userProfile.findUnique({ where: { userId: user.id } }))) {
      await prisma.userProfile.create({ data: { userId: user.id } });
    }

    const tokenHash = hash(`demo:session:${user.email}`);
    await prisma.session.upsert({
      where: { tokenHash },
      create: { userId: user.id, tokenHash, expiresAt: at(30, 12) },
      update: { expiresAt: at(30, 12) },
    });

    // Código consumido e antigo: não entra na janela de uma hora do limite de OTP.
    const codeHash = hash(`demo:otp:${user.email}`);
    if (!(await prisma.verificationCode.findFirst({ where: { email: user.email, codeHash } }))) {
      await prisma.verificationCode.create({
        data: {
          email: user.email,
          codeHash,
          requestIpHash: hash("demo:otp:ip"),
          expiresAt: at(-2, 12),
          consumedAt: at(-2, 12),
          createdAt: at(-2, 10),
        },
      });
    }
  }

  const roleSpecs = [
    {
      name: "admin",
      description: "Administração da plataforma",
      permissions: ["admin:verifications", "admin:catalog", "admin:tickets"],
    },
    {
      name: "provider",
      description: "Profissional aprovado",
      permissions: ["provider:profile", "provider:proposals", "provider:bookings"],
    },
    {
      name: "customer",
      description: "Cliente da plataforma",
      permissions: ["customer:bookings", "customer:requests", "customer:reviews"],
    },
  ];
  for (const roleSpec of roleSpecs) {
    const role = await prisma.role.upsert({
      where: { name: roleSpec.name },
      create: { name: roleSpec.name, description: roleSpec.description },
      update: { description: roleSpec.description },
    });
    for (const key of roleSpec.permissions) {
      const permission = await prisma.permission.upsert({ where: { key }, create: { key }, update: {} });
      await prisma.rolePermission.upsert({
        where: { roleId_permissionId: { roleId: role.id, permissionId: permission.id } },
        create: { roleId: role.id, permissionId: permission.id },
        update: {},
      });
    }
  }

  for (const provider of providers) {
    if (!(await prisma.providerLocation.findFirst({ where: { providerId: provider.id, label: "Salão principal" } }))) {
      await prisma.providerLocation.create({
        data: {
          providerId: provider.id,
          label: "Salão principal",
          latitude: provider.latitude,
          longitude: provider.longitude,
        },
      });
    }
  }

  const mainProvider = providers[0];
  if (mainProvider) {
    const closedDate = new Date("2027-01-01T00:00:00.000Z");
    await prisma.scheduleException.upsert({
      where: { providerId_date: { providerId: mainProvider.id, date: closedDate } },
      create: { providerId: mainProvider.id, date: closedDate, isWorking: false },
      update: { isWorking: false },
    });

    if (!(await prisma.timeBlock.findFirst({ where: { providerId: mainProvider.id, reason: "Bloqueio demonstrativo" } }))) {
      const startsAt = at(3, 12);
      await prisma.timeBlock.create({
        data: {
          providerId: mainProvider.id,
          startsAt,
          endsAt: new Date(startsAt.getTime() + 2 * 60 * 60_000),
          reason: "Bloqueio demonstrativo",
        },
      });
    }
  }

  const fileSpecs = [
    { key: "demo/request-ref-1.jpg", url: categoryPhotoForSlug("maquilhagem-preparacao-eventos", 0, 800) },
    { key: "demo/request-ref-2.jpg", url: categoryPhotoForSlug("maquilhagem-preparacao-eventos", 1, 800) },
    { key: "demo/portfolio-1.jpg", url: categoryPhotoForSlug("cabeleireiro-penteados-trancas", 0, 800) },
  ];
  for (const fileSpec of fileSpecs) {
    await prisma.file.upsert({
      where: { key: fileSpec.key },
      create: {
        key: fileSpec.key,
        url: fileSpec.url,
        mimeType: "image/jpeg",
        sizeBytes: 184_320,
        uploadedBy: customer.id,
        metadataStripped: true,
      },
      update: { url: fileSpec.url },
    });
  }

  const request = await prisma.serviceRequest.findFirst({ where: { title: "Maquilhagem para evento", customerId: customer.id } });
  const requestFile = await prisma.file.findUniqueOrThrow({ where: { key: "demo/request-ref-1.jpg" } });
  if (request) {
    await prisma.serviceRequestImage.upsert({
      where: { requestId_fileId: { requestId: request.id, fileId: requestFile.id } },
      create: { requestId: request.id, fileId: requestFile.id, position: 0 },
      update: {},
    });
  }

  if (!(await prisma.paymentMethod.findFirst({ where: { userId: customer.id, providerRef: "demo-multicaixa" } }))) {
    await prisma.paymentMethod.create({
      data: { userId: customer.id, type: "multicaixa_express", providerRef: "demo-multicaixa", isDefault: true },
    });
  }

  const demoNotifications = await prisma.notification.findMany({ where: { dedupeKey: { startsWith: "demo:" } } });
  for (const notification of demoNotifications) {
    if (!(await prisma.notificationDelivery.findFirst({ where: { notificationId: notification.id, channel: "in_app" } }))) {
      await prisma.notificationDelivery.create({
        data: {
          notificationId: notification.id,
          channel: "in_app",
          status: "sent",
          sentAt: notification.createdAt,
        },
      });
    }
  }

  const booking = await prisma.booking.findUnique({ where: { reference: "NB-DEMO0001" } });
  const shareSpecs = [
    ...(request ? [{ kind: "request", targetId: request.id, ownerId: customer.id }] : []),
    ...(mainProvider ? [{ kind: "provider", targetId: mainProvider.id, ownerId: mainProvider.userId }] : []),
  ];
  for (const spec of shareSpecs) {
    const tokenHash = hash(`${process.env.JWT_SECRET ?? ""}:demo:share:${spec.kind}:${spec.targetId}`);
    await prisma.shareLink.upsert({
      where: { tokenHash },
      create: { ownerId: spec.ownerId, kind: spec.kind, targetId: spec.targetId, tokenHash, expiresAt: at(30, 12) },
      update: {},
    });
  }

  const auditSpecs = [
    { actorId: admin.id, action: "demo.seed", entityType: "User", entityId: customer.id, metadata: { source: "seed" } },
    ...(booking
      ? [
          {
            actorId: customer.id,
            action: "demo.booking.created",
            entityType: "Booking",
            entityId: booking.id,
            metadata: { reference: booking.reference },
          },
        ]
      : []),
    ...(mainProvider
      ? [
          {
            actorId: admin.id,
            action: "demo.provider.approved",
            entityType: "Provider",
            entityId: mainProvider.id,
            metadata: { displayName: mainProvider.displayName },
          },
        ]
      : []),
  ];
  for (const spec of auditSpecs) {
    if (!(await prisma.auditLog.findFirst({ where: { action: spec.action, entityId: spec.entityId } }))) {
      await prisma.auditLog.create({ data: { ...spec, createdAt: at(-1, 12) } });
    }
  }

  const outboxSpecs = [
    ...(booking
      ? [
          {
            aggregateType: "Booking",
            aggregateId: booking.id,
            eventType: "booking.confirmed",
            payload: { reference: booking.reference },
          },
        ]
      : []),
    ...(request
      ? [
          {
            aggregateType: "ServiceRequest",
            aggregateId: request.id,
            eventType: "request.created",
            payload: { title: request.title },
          },
        ]
      : []),
  ];
  for (const spec of outboxSpecs) {
    if (!(await prisma.outboxEvent.findFirst({ where: { eventType: spec.eventType, aggregateId: spec.aggregateId } }))) {
      await prisma.outboxEvent.create({ data: { ...spec, processedAt: at(-1, 12), createdAt: at(-1, 12) } });
    }
  }

  const processedEventId = "demo:event:booking-confirmed";
  await prisma.processedEvent.upsert({
    where: { eventId: processedEventId },
    create: { eventId: processedEventId, processedAt: at(-1, 12) },
    update: {},
  });

  const idempotencyKey = "demo:idem:booking-confirmed";
  await prisma.idempotencyRecord.upsert({
    where: { key: idempotencyKey },
    create: {
      key: idempotencyKey,
      userId: customer.id,
      operation: "booking.confirm",
      response: { success: true, reference: booking?.reference ?? null },
      createdAt: at(-1, 12),
    },
    update: {},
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
  console.warn(
    "Dados de demonstração criados: admin@ngalaboba.ao, cliente@exemplo.ao e os profissionais " +
      DEMO_PROVIDERS.map((provider) => provider.email).join(", ") +
      ".",
  );
  console.warn("Estas contas não podem existir num ambiente de piloto ou produção; ver docs/runbook-pilot.md.");
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
