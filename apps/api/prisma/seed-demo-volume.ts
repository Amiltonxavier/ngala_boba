import type { PrismaClient } from "../src/generated/prisma/client";
import { categoryPhoto, documentPhoto, portraitPhoto } from "./seed-images";

/**
 * Realistic, repeatable development data for every MVP table.
 *
 * Rows use fixed UUIDs and natural keys so running the seed twice keeps the
 * same records instead of duplicating them. Production never runs this file:
 * `seed.ts` calls it only when demo seeding is enabled.
 */

const fixedUuid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;

const NEIGHBORHOODS = [
  "Talatona",
  "Kilamba",
  "Miramar",
  "Alvalade",
  "Benfica",
  "Viana",
  "Cacuaco",
  "Maianga",
  "Rangel",
  "Ingombota",
  "Samba",
  "Camama",
  "Belas",
  "Kilamba Kiaxi",
  "Cazenga",
  "Golfe",
  "Morro Bento",
  "Gamek",
  "Tala-Hady",
  "Patriota",
  "Nova Vida",
  "Vila Alice",
  "Zango",
  "Palanca",
];

const CATEGORY_SLUGS = [
  "barbearia-cuidados-masculinos",
  "cabeleireiro-penteados-trancas",
  "manicure-pedicure",
  "aplicacao-manutencao-perucas",
  "maquilhagem-preparacao-eventos",
];

/** displayName, category index, neighborhood */
const PROVIDERS: Array<[string, number, string]> = [
  ["Beatriz Kiala", 1, "Talatona"],
  ["Carlos Domingos", 0, "Maianga"],
  ["Daniela Fortunato", 2, "Kilamba"],
  ["Eduardo Baptista", 0, "Benfica"],
  ["Filomena Kunda", 1, "Miramar"],
  ["Gabriel Muhongo", 0, "Alvalade"],
  ["Helena Neto", 2, "Talatona"],
  ["Isaías Tchivinda", 0, "Viana"],
  ["Joana Cabral", 1, "Ingombota"],
  ["Kiala Sebastião", 4, "Talatona"],
  ["Luísa Miguel", 2, "Kilamba"],
  ["Mário Quissanga", 0, "Cacuaco"],
  ["Nádia Bumba", 1, "Samba"],
  ["Osvaldo Chissola", 3, "Miramar"],
  ["Paula Gonga", 4, "Alvalade"],
  ["Quintino Mateus", 0, "Rangel"],
  ["Rosa Chalala", 3, "Camama"],
  ["Samuel Kambundu", 0, "Tala-Hady"],
  ["Teresa Kialunda", 4, "Talatona"],
  ["Ulisses Paim", 2, "Gamek"],
  ["Vera Kambala", 1, "Kilamba Kiaxi"],
  ["Wilson Cassule", 0, "Golfe"],
  ["Ximena Tchipa", 3, "Patriota"],
  ["Yuri Kambanda", 0, "Zango"],
  ["Zulmira Neto", 4, "Benfica"],
  ["Adão Kambamba", 0, "Cazenga"],
  ["Benedita Chissapa", 1, "Belas"],
  ["Cristóvão Katchi", 0, "Sambizanga"],
  ["Domingas Tchilala", 2, "Cacuaco"],
  ["Elias Kapangala", 0, "Viana"],
  ["Fátima Kambundu", 1, "Nova Vida"],
  ["Gonçalo Mendes", 0, "Morro Bento"],
  ["Helga Katchipala", 4, "Miramar"],
  ["Ivo Tchissola", 3, "Kilamba"],
  ["Jacinta Kambala", 2, "Zango"],
  ["Kevin Kapata", 0, "Vila Alice"],
  ["Laurinda Chitué", 1, "Tala-Hady"],
  ["Manuel Kambanda", 0, "Patriota"],
  ["Nélia Quissanga", 2, "Ingombota"],
  ["Octávio Katchi", 0, "Rangel"],
  ["Palmira Tchipa", 4, "Camama"],
  ["Quirino Bumba", 0, "Maianga"],
  ["Rita Kialunda", 1, "Benfica"],
  ["Sebastião Kunda", 0, "Golfe"],
  ["Tânia Chissola", 2, "Talatona"],
  ["Ubaldo Kambamba", 0, "Samba"],
  ["Vânia Neto", 4, "Alvalade"],
  ["Wagner Cassule", 0, "Gamek"],
  ["Yara Kambundu", 3, "Cacuaco"],
  ["Zacarias Tchivinda", 0, "Viana"],
  ["Alzira Kambala", 1, "Kilamba Kiaxi"],
  ["Baltazar Kunda", 0, "Belas"],
  ["Cremilda Tchipa", 2, "Talatona"],
  ["Delfina Chitué", 4, "Miramar"],
  ["Emanuel Kapata", 0, "Zango"],
  ["Filipa Kambanda", 1, "Nova Vida"],
  ["Gaspar Katchi", 0, "Camama"],
  ["Hilária Quissanga", 2, "Cazenga"],
];

const CUSTOMERS: Array<[string, string]> = [
  ["Albertina dos Santos", "Talatona"],
  ["Bruno Fernandes", "Maianga"],
  ["Célia Cardoso", "Kilamba"],
  ["Dinis Pascoal", "Benfica"],
  ["Elsa Martins", "Miramar"],
  ["Fábio Quissanga", "Alvalade"],
  ["Gertrudes Bumba", "Viana"],
  ["Hélder Tchivinda", "Talatona"],
  ["Inês Domingos", "Ingombota"],
  ["Joaquim Paim", "Cacuaco"],
  ["Kátia Sebastião", "Samba"],
  ["Lúcio Kambanda", "Camama"],
  ["Madalena Gonga", "Talatona"],
  ["Nuno Cassule", "Rangel"],
  ["Olga Chalala", "Kilamba"],
  ["Pedro Kialunda", "Gamek"],
  ["Quitéria Neto", "Tala-Hady"],
  ["Rui Tchipa", "Patriota"],
  ["Sónia Miguel", "Nova Vida"],
  ["Tomás Fortunato", "Vila Alice"],
  ["Ubaldo Chissapa", "Cazenga"],
  ["Vera Kambanda", "Belas"],
  ["Wilson Tchilala", "Sambizanga"],
  ["Xavier Kapangala", "Viana"],
  ["Yasmina Kunda", "Nova Vida"],
  ["Zélia Katchipala", "Morro Bento"],
  ["Adelino Tchissola", "Miramar"],
  ["Bárbara Kambala", "Kilamba"],
  ["Custódio Kapata", "Zango"],
  ["Débora Chitué", "Vila Alice"],
  ["Edmundo Kambanda", "Tala-Hady"],
  ["Fernanda Quissanga", "Patriota"],
  ["Gilberto Katchi", "Ingombota"],
  ["Hermínia Tchipa", "Rangel"],
  ["Isabel Bumba", "Camama"],
  ["Júlio Kialunda", "Maianga"],
  ["Lídia Kunda", "Benfica"],
  ["Mateus Chissola", "Golfe"],
  ["Natália Kambamba", "Talatona"],
  ["Osvaldo Neto", "Samba"],
  ["Palmira Cassule", "Alvalade"],
  ["Quirina Kambundu", "Gamek"],
  ["Rafael Tchivinda", "Cacuaco"],
  ["Salomé Kambala", "Viana"],
  ["Tadeu Kunda", "Kilamba Kiaxi"],
  ["Úrsula Tchipa", "Belas"],
  ["Valentim Chitué", "Talatona"],
  ["Waldemar Kapata", "Miramar"],
  ["Xénia Kambanda", "Zango"],
  ["Yolanda Katchi", "Nova Vida"],
  ["Zacarias Quissanga", "Camama"],
  ["Amélia dos Prazeres", "Cazenga"],
  ["Benedito Katchipala", "Sambizanga"],
  ["Cecília Tchissola", "Viana"],
  ["Domingos Kambala", "Morro Bento"],
  ["Ester Kapata", "Kilamba"],
  ["Faustino Chitué", "Tala-Hady"],
  ["Graciete Kambanda", "Patriota"],
];

const SERVICES_BY_CATEGORY = [
  [
    { name: "Corte clássico", price: 6000, duration: 45, description: "Corte à tesoura, lavagem e finalização com produtos masculinos." },
    { name: "Degradê com desenho", price: 8000, duration: 60, description: "Degradê personalizado com desenho e acabamento na navalha." },
    { name: "Corte e barba", price: 10000, duration: 75, description: "Corte completo com barba desenhada, toalha quente e hidratação." },
    { name: "Barba terapia", price: 5000, duration: 30, description: "Modelagem de barba com óleo, toalha quente e bálsamo." },
  ],
  [
    { name: "Tranças box braids", price: 18000, duration: 180, description: "Box braids médias com material incluído e finalização." },
    { name: "Knotless braids", price: 22000, duration: 240, description: "Knotless braids leves, sem nós, com acabamento natural." },
    { name: "Escova e brushing", price: 9000, duration: 60, description: "Lavagem, escova modeladora e finalização para eventos." },
    { name: "Coloração e madeixas", price: 25000, duration: 150, description: "Coloração profissional com madeixas e tratamento de Brilho." },
  ],
  [
    { name: "Manicure com verniz", price: 4500, duration: 45, description: "Manicure completa com cutículas tratadas e verniz de longa duração." },
    { name: "Verniz gel", price: 7500, duration: 60, description: "Verniz gel com preparação e acabamento brilhante." },
    { name: "Unhas de gel", price: 12000, duration: 90, description: "Alongamento em gel com formato à escolha e decoração simples." },
    { name: "Pedicure completa", price: 6500, duration: 60, description: "Pedicure com esfoliação, cutículas e verniz." },
  ],
  [
    { name: "Aplicação de peruca", price: 15000, duration: 90, description: "Colocação de peruca com fixação segura e ajuste ao formato." },
    { name: "Instalação de lace", price: 28000, duration: 180, description: "Instalação de lace frontal com colagem e finalização natural." },
    { name: "Manutenção de extensões", price: 12000, duration: 120, description: "Manutenção de extensões, remoção de resíduos e reaplicação." },
    { name: "Corte e styling de peruca", price: 10000, duration: 75, description: "Corte e modelagem de peruca com acabamento personalizado." },
  ],
  [
    { name: "Maquilhagem social", price: 12000, duration: 60, description: "Maquilhagem social com preparação de pele e pestanas." },
    { name: "Maquilhagem para noivas", price: 35000, duration: 120, description: "Maquilhagem de noiva com prova, preparação e retoques." },
    { name: "Preparação de noivos", price: 30000, duration: 120, description: "Preparação completa de noivos, com maquilhagem e barba." },
    { name: "Maquilhagem para fotografia", price: 18000, duration: 90, description: "Maquilhagem para estúdio, com acabamento para luz forte." },
  ],
];

const REVIEW_COMMENTS = [
  "Trabalho impecável e muito pontual. Recomendo.",
  "Fiquei muito satisfeita com o resultado. Voltarei.",
  "Profissional atenciosa e o espaço é acolhedor.",
  "Cumpriu tudo o que combinámos, sem surpresas.",
  "Gostei muito do acabamento e da simpatia.",
  "Serviço cuidado e material de qualidade.",
  "Chegou a horas e o resultado ficou como pedi.",
  "Experiência excelente, voltarei com certeza.",
  "Muito profissional e paciente com o detalhe.",
  "O resultado superou as minhas expectativas.",
];

const REQUEST_TITLES_BY_CATEGORY = [
  ["Corte e barba para casamento", "Degradê com desenho para evento"],
  ["Tranças para evento no fim de semana", "Penteado para batizado"],
  ["Unhas de gel para aniversário", "Pedicure completa ao sábado"],
  ["Instalação de lace para sessão de fotos", "Manutenção de extensões esta semana"],
  ["Maquilhagem para noiva em Talatona", "Maquilhagem para sessão de fotos"],
];

const slugify = (value: string) =>
  value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

const startOfToday = () => {
  const date = new Date();
  date.setHours(0, 0, 0, 0);
  return date;
};

const daysFrom = (base: Date, days: number, hour = 9) => {
  const date = new Date(base.getTime() + days * 86_400_000);
  date.setHours(hour, 0, 0, 0);
  return date;
};

export async function seedDemoVolume(prisma: PrismaClient): Promise<void> {
  const now = startOfToday();

  const categories = await prisma.category.findMany({ where: { slug: { in: CATEGORY_SLUGS } } });
  const categoryBySlug = new Map(categories.map((category) => [category.slug, category]));
  const rootCategories = CATEGORY_SLUGS.map((slug) => categoryBySlug.get(slug)!);
  if (rootCategories.some((category) => !category)) {
    throw new Error("As categorias do MVP têm de existir antes do seed de volume.");
  }

  // Users and profiles ------------------------------------------------------
  // Contas que já existem nunca são reescritas: se o e-mail de demonstração
  // pertencer a outra conta, essa pessoa de demonstração é ignorada e a conta
  // real fica intacta. Correr o seed outra vez mantém as mesmas contagens.
  const emailBelongsToOtherUser = async (email: string, id: string): Promise<boolean> => {
    const existing = await prisma.user.findUnique({ where: { email }, select: { id: true } });
    return Boolean(existing && existing.id !== id);
  };

  const customerIds: string[] = [];
  for (const [index, [fullName, neighborhood]] of CUSTOMERS.entries()) {
    const userId = fixedUuid(100 + index);
    const email = `cliente${String(index + 1).padStart(2, "0")}@exemplo.ao`;
    if (await emailBelongsToOtherUser(email, userId)) continue;
    await prisma.user.upsert({
      where: { id: userId },
      create: {
        id: userId,
        email,
        fullName,
        phone: `+2449230${String(10000 + index).slice(-5)}`,
        role: "customer",
        isVerified: true,
      },
      update: {},
    });
    await prisma.userProfile.upsert({
      where: { userId },
      create: {
        userId,
        city: "Luanda",
        neighborhood,
        locationConsentAt: new Date(),
        locationSource: "manual",
        avatarUrl: portraitPhoto(email, 400),
      },
      update: { avatarUrl: portraitPhoto(email, 400), locationConsentAt: new Date(), locationSource: "manual" },
    });
    customerIds.push(userId);
  }

  type ProviderRecord = {
    providerId: string;
    userId: string;
    verificationId: string;
    serviceIds: string[];
    approved: boolean;
  };
  const providers: ProviderRecord[] = [];

  for (const [index, [displayName, categoryIndex, neighborhood]] of PROVIDERS.entries()) {
    const userId = fixedUuid(1000 + index);
    const providerId = fixedUuid(200 + index);
    const verificationId = fixedUuid(3000 + index);
    const email = `profissional${String(index + 1).padStart(2, "0")}@exemplo.ao`;
    if (await emailBelongsToOtherUser(email, userId)) continue;
    const approved = index < 54;
    const verificationStatus = approved ? "approved" : index < 56 ? "pending" : "rejected";

    await prisma.user.upsert({
      where: { id: userId },
      create: {
        id: userId,
        email,
        fullName: displayName,
        phone: `+2449240${String(10000 + index).slice(-5)}`,
        role: "provider",
        isVerified: true,
      },
      update: {},
    });
    await prisma.userProfile.upsert({
      where: { userId },
      create: {
        userId,
        city: "Luanda",
        neighborhood,
        locationConsentAt: new Date(),
        locationSource: "manual",
        avatarUrl: portraitPhoto(email, 400),
      },
      update: { avatarUrl: portraitPhoto(email, 400), locationConsentAt: new Date(), locationSource: "manual" },
    });

    await prisma.provider.upsert({
      where: { userId },
      create: {
        id: providerId,
        userId,
        displayName,
        slug: slugify(displayName),
        bio: `Profissional de beleza em ${neighborhood}, Luanda, com atendimento no estabelecimento e materiais profissionais.`,
        city: "Luanda",
        neighborhood,
        latitude: -8.83 - index * 0.004,
        longitude: 13.14 + index * 0.005,
        serviceRadiusKm: 25,
        modalities: ["salon"],
        photoUrl: portraitPhoto(displayName, 800),
        isVerified: approved,
      },
      update: {
        displayName,
        bio: `Profissional de beleza em ${neighborhood}, Luanda, com atendimento no estabelecimento e materiais profissionais.`,
        city: "Luanda",
        neighborhood,
        modalities: ["salon"],
        photoUrl: portraitPhoto(displayName, 800),
        isVerified: approved,
      },
    });

    const categoryId = rootCategories[categoryIndex].id;
    await prisma.providerCategory.upsert({
      where: { providerId_categoryId: { providerId, categoryId } },
      create: { providerId, categoryId },
      update: {},
    });

    await prisma.providerVerification.upsert({
      where: { id: verificationId },
      create: {
        id: verificationId,
        providerId,
        documentType: "id",
        documentUrl: documentPhoto(`documento-${index}`),
        status: verificationStatus,
        reviewedAt: verificationStatus === "pending" ? null : daysFrom(now, -20 + index),
        rejectionReason:
          verificationStatus === "rejected" ? "Documento ilegível. Envia uma fotografia nítida do documento." : null,
      },
      update: {
        documentUrl: documentPhoto(`documento-${index}`),
        status: verificationStatus,
        rejectionReason:
          verificationStatus === "rejected" ? "Documento ilegível. Envia uma fotografia nítida do documento." : null,
      },
    });

    for (const slot of [0, 1]) {
      await prisma.providerLocation.upsert({
        where: { id: fixedUuid(4000 + index * 2 + slot) },
        create: {
          id: fixedUuid(4000 + index * 2 + slot),
          providerId,
          label: slot === 0 ? `${neighborhood} · studio` : `${NEIGHBORHOODS[(index + 3) % NEIGHBORHOODS.length]} · espaço parceiro`,
          latitude: -8.83 - index * 0.004 + slot * 0.01,
          longitude: 13.14 + index * 0.005 - slot * 0.01,
        },
        update: {},
      });
    }

    for (const slot of [0, 1]) {
      await prisma.providerPortfolio.upsert({
        where: { id: fixedUuid(5000 + index * 2 + slot) },
        create: {
          id: fixedUuid(5000 + index * 2 + slot),
          providerId,
          imageUrl: categoryPhoto(categoryIndex, slot, 800),
          caption:
            slot === 0
              ? `Resultado recente em ${neighborhood}`
              : `${categoryBySlug.get(CATEGORY_SLUGS[categoryIndex])!.name} · finalização`,
        },
        update: { imageUrl: categoryPhoto(categoryIndex, slot, 800) },
      });
    }

    const pool = SERVICES_BY_CATEGORY[categoryIndex];
    const ids: string[] = [];
    for (const slot of [0, 1]) {
      const service = pool[(index + slot) % pool.length];
      const serviceId = fixedUuid(6000 + index * 2 + slot);
      ids.push(serviceId);
      await prisma.service.upsert({
        where: { id: serviceId },
        create: {
          id: serviceId,
          providerId,
          categoryId,
          name: service.name,
          description: service.description,
          priceKz: service.price,
          durationMinutes: service.duration,
          modalities: ["salon"],
          photos: [
            categoryPhoto(categoryIndex, slot, 800),
            categoryPhoto(categoryIndex, slot + 1, 800),
          ],
          travelFeeKz: 0,
          isActive: slot === 0 ? true : index % 4 !== 0,
        },
        update: {
          categoryId,
          name: service.name,
          description: service.description,
          priceKz: service.price,
          durationMinutes: service.duration,
          modalities: ["salon"],
          photos: [
            categoryPhoto(categoryIndex, slot, 800),
            categoryPhoto(categoryIndex, slot + 1, 800),
          ],
          isActive: slot === 0 ? true : index % 4 !== 0,
        },
      });
      await prisma.serviceAddon.upsert({
        where: { id: fixedUuid(7000 + index * 2 + slot) },
        create: {
          id: fixedUuid(7000 + index * 2 + slot),
          serviceId,
          name: slot === 0 ? "Hidratação extra" : "Finalização premium",
          priceKz: slot === 0 ? 2000 : 3500,
          durationMinutes: slot === 0 ? 15 : 20,
        },
        update: {},
      });
    }
    providers.push({ providerId, userId, verificationId, serviceIds: ids, approved });

    for (let day = 1; day <= 6; day += 1) {
      await prisma.schedule.upsert({
        where: {
          providerId_dayOfWeek_startTime: { providerId, dayOfWeek: day, startTime: "09:00" },
        },
        create: { providerId, dayOfWeek: day, startTime: "09:00", endTime: "17:00" },
        update: {},
      });
    }

    await prisma.scheduleException.upsert({
      where: { providerId_date: { providerId, date: daysFrom(now, 15 + (index % 10)) } },
      create: {
        providerId,
        date: daysFrom(now, 15 + (index % 10)),
        isWorking: false,
      },
      update: {},
    });

    await prisma.timeBlock.upsert({
      where: { id: fixedUuid(8000 + index) },
      create: {
        id: fixedUuid(8000 + index),
        providerId,
        startsAt: daysFrom(now, 7 + (index % 5), 14),
        endsAt: daysFrom(now, 7 + (index % 5), 16),
        reason: index % 2 === 0 ? "Formação profissional" : "Consulta médica",
      },
      update: {},
    });
  }

  const activeProviders = providers.filter((provider) => provider.approved);
  if (activeProviders.length === 0) return;

  // Files and payment methods ---------------------------------------------
  for (let index = 0; index < 60; index += 1) {
    const url = categoryPhoto(index % 5, index, 800);
    await prisma.file.upsert({
      where: { id: fixedUuid(10_000 + index) },
      create: {
        id: fixedUuid(10_000 + index),
        key: `seed/upload-${index}.jpg`,
        url,
        mimeType: "image/jpeg",
        sizeBytes: 720_000 + index * 1000,
        uploadedBy: activeProviders[index % activeProviders.length].userId,
      },
      update: { url, mimeType: "image/jpeg" },
    });
  }

  for (let index = 0; index < customerIds.length; index += 1) {
    await prisma.paymentMethod.upsert({
      where: { id: fixedUuid(9000 + index) },
      create: {
        id: fixedUuid(9000 + index),
        userId: customerIds[index],
        type: index % 3 === 0 ? "cash" : "multicaixa_express",
        isDefault: true,
      },
      update: {},
    });
  }

  // Bookings, payments and reviews ----------------------------------------
  const statuses = [
    ...Array.from({ length: 54 }, () => "completed"),
    ...Array.from({ length: 5 }, () => "confirmed"),
    ...Array.from({ length: 4 }, () => "pending"),
    ...Array.from({ length: 3 }, () => "cancelled"),
  ];

  for (let index = 0; index < statuses.length; index += 1) {
    const status = statuses[index];
    const activeProvider = activeProviders[index % activeProviders.length];
    const providerId = activeProvider.providerId;
    const serviceId = activeProvider.serviceIds[0];
    const service = await prisma.service.findUniqueOrThrow({ where: { id: serviceId } });
    const startsAt =
      status === "confirmed" || status === "pending"
        ? daysFrom(now, 1 + (index % 10), 9 + (index % 6))
        : daysFrom(now, -(3 + index), 9 + (index % 6));
    const duration = service.durationMinutes;
    const endsAt = new Date(startsAt.getTime() + duration * 60_000);
    const price = Number(service.priceKz);
    const commissionRate = 0.1;
    const commissionKz = Math.round(price * commissionRate);
    const bookingId = fixedUuid(11_000 + index);
    const cancelledAt = status === "cancelled" ? daysFrom(now, -(1 + index)) : null;
    const completedAt = status === "completed" ? daysFrom(now, -(1 + index)) : null;

    await prisma.booking.upsert({
      where: { id: bookingId },
      create: {
        id: bookingId,
        reference: `NG-${2400 + index}`,
        customerId: customerIds[index % customerIds.length],
        providerId,
        serviceId,
        status,
        startsAt,
        endsAt,
        modality: "salon",
        servicePriceKz: price,
        addonTotalKz: 0,
        travelKz: 0,
        commissionRate,
        commissionKz,
        platformFeeKz: 0,
        totalKz: price,
        providerPayoutKz: price - commissionKz,
        cancelledAt,
        completedAt,
      },
      update: { status, startsAt, endsAt, cancelledAt, completedAt },
    });

    await prisma.bookingItem.upsert({
      where: { id: fixedUuid(12_000 + index) },
      create: {
        id: fixedUuid(12_000 + index),
        bookingId,
        name: service.name,
        priceKz: price,
        durationMinutes: duration,
        isAddon: false,
      },
      update: { name: service.name, priceKz: price, durationMinutes: duration },
    });

    await prisma.bookingStatusHistory.upsert({
      where: { id: fixedUuid(13_000 + index * 2) },
      create: {
        id: fixedUuid(13_000 + index * 2),
        bookingId,
        fromStatus: null,
        toStatus: "pending",
        note: "Reserva criada pelo cliente.",
        createdAt: daysFrom(now, -(10 + index)),
      },
      update: {},
    });
    if (status !== "pending") {
      await prisma.bookingStatusHistory.upsert({
        where: { id: fixedUuid(13_001 + index * 2) },
        create: {
          id: fixedUuid(13_001 + index * 2),
          bookingId,
          fromStatus: "pending",
          toStatus: status === "cancelled" ? "cancelled" : "confirmed",
          note: status === "cancelled" ? "Cancelada pelo cliente." : "Confirmada pelo profissional.",
          createdAt: daysFrom(now, -(8 + index)),
        },
        update: { toStatus: status === "cancelled" ? "cancelled" : "confirmed" },
      });
    }

    if (status === "completed") {
      await prisma.bookingStatusHistory.upsert({
        where: { id: fixedUuid(13_500 + index) },
        create: {
          id: fixedUuid(13_500 + index),
          bookingId,
          fromStatus: "confirmed",
          toStatus: "completed",
          note: "Serviço concluído.",
          createdAt: completedAt!,
        },
        update: { createdAt: completedAt! },
      });
    }

    if (status !== "cancelled") {
      await prisma.payment.upsert({
        where: { bookingId },
        create: {
          id: fixedUuid(14_000 + index),
          bookingId,
          method: index % 2 === 0 ? "cash" : "multicaixa_express",
          amountKz: price,
          status: status === "completed" ? "paid" : "pending",
          reference: `PAG-${2400 + index}`,
          paidAt: status === "completed" ? daysFrom(now, -(2 + index)) : null,
        },
        update: { status: status === "completed" ? "paid" : "pending" },
      });
    }

    if (status === "completed") {
      const reviewId = fixedUuid(15_000 + index);
      await prisma.review.upsert({
        where: { bookingId },
        create: {
          id: reviewId,
          bookingId,
          customerId: customerIds[index % customerIds.length],
          providerId,
          rating: 4 + (index % 2),
          comment: REVIEW_COMMENTS[index % REVIEW_COMMENTS.length],
          createdAt: daysFrom(now, -(1 + index)),
        },
        update: {},
      });
    }
  }

  // Requests, candidates and proposals ------------------------------------
  for (let index = 0; index < 58; index += 1) {
    const requestId = fixedUuid(16_000 + index);
    const categoryIndex = index % rootCategories.length;
    const category = rootCategories[categoryIndex]!;
    const requestCustomerId = customerIds[(index + 3) % customerIds.length]!;
    const city = "Luanda";
    const neighborhood = NEIGHBORHOODS[(index * 3) % NEIGHBORHOODS.length];
    const status = index < 15 ? "open" : "closed";

    await prisma.serviceRequest.upsert({
      where: { id: requestId },
      create: {
        id: requestId,
        customerId: requestCustomerId,
        categoryId: category.id,
        title: REQUEST_TITLES_BY_CATEGORY[categoryIndex]![index % 2]!,
        description:
          "Preciso de um profissional para este serviço. Tenho flexibilidade de horário e posso deslocar-me ao estabelecimento.",
        modality: "salon",
        desiredDate: daysFrom(now, 5 + index),
        city,
        neighborhood,
        status,
        createdAt: daysFrom(now, -(2 + index)),
      },
      update: {
        status,
        categoryId: category.id,
        title: REQUEST_TITLES_BY_CATEGORY[categoryIndex]![index % 2]!,
        desiredDate: daysFrom(now, 5 + index),
        city,
        neighborhood,
      },
    });

    const requestFileId = fixedUuid(31_000 + index);
    await prisma.file.upsert({
      where: { id: requestFileId },
      create: {
        id: requestFileId,
        key: `seed/request-ref-${index}.jpg`,
        url: categoryPhoto(categoryIndex, index, 800),
        mimeType: "image/jpeg",
        sizeBytes: 640_000 + index * 500,
        uploadedBy: requestCustomerId,
        metadataStripped: true,
      },
      update: {},
    });
    await prisma.serviceRequestImage.upsert({
      where: { requestId_fileId: { requestId, fileId: requestFileId } },
      create: {
        id: fixedUuid(32_000 + index),
        requestId,
        fileId: requestFileId,
        position: 0,
      },
      update: {},
    });

    const candidateProviders = [
      activeProviders[(index * 2) % activeProviders.length].providerId,
      activeProviders[(index * 2 + 1) % activeProviders.length].providerId,
    ];
    for (const providerId of candidateProviders) {
      await prisma.matchCandidate.upsert({
        where: { requestId_providerId: { requestId, providerId } },
        create: {
          requestId,
          providerId,
          score: 60 + ((index * 7) % 40),
          notifiedAt: daysFrom(now, -(1 + index)),
        },
        update: {},
      });
    }

    const proposalStatuses = status === "open" ? ["pending", "pending"] : ["rejected", "expired"];
    for (const slot of [0, 1]) {
      await prisma.proposal.upsert({
        where: { id: fixedUuid(17_000 + index * 2 + slot) },
        create: {
          id: fixedUuid(17_000 + index * 2 + slot),
          requestId,
          providerId: candidateProviders[slot],
          priceKz: 15_000 + (index % 6) * 2_500 + slot * 1_000,
          travelKz: 0,
          message:
            slot === 0
              ? "Consigo atender na data indicada, com material incluído."
              : "Tenho disponibilidade no período da tarde e posso ajustar o horário.",
          validUntil: daysFrom(now, 2 + index),
          startTime: slot === 0 ? "10:00" : "14:00",
          durationMinutes: 120,
          status: proposalStatuses[slot],
          createdAt: daysFrom(now, -(index % 5)),
        },
        update: { status: proposalStatuses[slot] },
      });
    }
  }

  // Notifications, deliveries, tickets, audit, outbox and idempotency -------
  for (let index = 0; index < 58; index += 1) {
    const notificationId = fixedUuid(18_000 + index);
    const activeProvider = activeProviders[index % activeProviders.length];
    const userId =
      index % 2 === 0 ? customerIds[index % customerIds.length] : activeProvider.userId;
    const bookingId = fixedUuid(11_000 + (index % statuses.length));
    const isProvider = index % 2 === 1;
    const type = isProvider ? "booking_created" : "booking_confirmed";

    await prisma.notification.upsert({
      where: { dedupeKey: `seed-notification-${index}` },
      create: {
        id: notificationId,
        dedupeKey: `seed-notification-${index}`,
        userId,
        type,
        title: isProvider ? "Nova reserva recebida" : "Reserva confirmada",
        body: isProvider
          ? "Tens uma nova reserva para confirmar na tua agenda."
          : "O profissional confirmou a tua reserva. Consulta os detalhes.",
        data: { bookingId },
        isRead: index % 3 === 0,
        createdAt: daysFrom(now, -(index % 6)),
      },
      update: {},
    });

    await prisma.notificationDelivery.upsert({
      where: { id: fixedUuid(19_000 + index) },
      create: {
        id: fixedUuid(19_000 + index),
        notificationId,
        channel: "in_app",
        status: "sent",
        sentAt: daysFrom(now, -(index % 6)),
      },
      update: {},
    });

    await prisma.supportTicket.upsert({
      where: { id: fixedUuid(20_000 + index) },
      create: {
        id: fixedUuid(20_000 + index),
        userId: customerIds[index % customerIds.length],
        subject: index % 4 === 0 ? "Reserva não aparece na agenda" : "Dúvida sobre pagamento no local",
        description:
          index % 4 === 0
            ? "O profissional confirmou por telefone, mas a reserva continua pendente na aplicação."
            : "Combinei pagamento em dinheiro no estabelecimento. Como fica registado?",
        status: index < 30 ? "open" : "resolved",
        resolutionNote:
          index < 30 ? null : "Confirmámos a reserva com o profissional e actualizámos o estado.",
        resolvedAt: index < 30 ? null : daysFrom(now, -(index % 8)),
        createdAt: daysFrom(now, -(index % 10)),
      },
      update: {},
    });

    await prisma.auditLog.upsert({
      where: { id: fixedUuid(21_000 + index) },
      create: {
        id: fixedUuid(21_000 + index),
        actorId: null,
        action: index % 2 === 0 ? "booking.status_changed" : "provider.verification_reviewed",
        entityType: index % 2 === 0 ? "Booking" : "ProviderVerification",
        entityId: index % 2 === 0 ? bookingId : activeProvider.verificationId,
        metadata: { source: "seed", index },
        createdAt: daysFrom(now, -(index % 12)),
      },
      update: {},
    });

    await prisma.outboxEvent.upsert({
      where: { id: fixedUuid(22_000 + index) },
      create: {
        id: fixedUuid(22_000 + index),
        aggregateType: "Booking",
        aggregateId: bookingId,
        eventType: index % 3 === 0 ? "booking.confirmed" : "booking.created",
        payload: { bookingId, seeded: true },
        processedAt: index % 4 === 0 ? daysFrom(now, -(index % 5)) : null,
        createdAt: daysFrom(now, -(index % 7)),
      },
      update: {},
    });

    await prisma.processedEvent.upsert({
      where: { eventId: `seed-event-${index}` },
      create: {
        id: fixedUuid(23_000 + index),
        eventId: `seed-event-${index}`,
        processedAt: daysFrom(now, -(index % 7)),
      },
      update: {},
    });

    await prisma.idempotencyRecord.upsert({
      where: { key: `seed-idempotency-${index}` },
      create: {
        id: fixedUuid(24_000 + index),
        key: `seed-idempotency-${index}`,
        userId: customerIds[index % customerIds.length],
        operation: "POST /api/v1/bookings",
        response: { status: 201, seeded: true, index },
      },
      update: {},
    });
  }
}
