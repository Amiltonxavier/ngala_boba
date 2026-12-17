import { distanceKm } from "@ngala/shared";
import { Prisma } from "../generated/prisma/client";
import { Errors } from "./errors";

/**
 * Booking consistency rules shared by every path that creates or moves a booking
 * (direct booking, reschedule and accepted proposal). All checks receive the
 * Prisma client of the surrounding transaction so the decision and the write are
 * atomic and a concurrent request cannot slip in between them.
 */
export type DbClient = Prisma.TransactionClient;

const BLOCKING_STATUSES = ["confirmed", "in_progress"];

export function luandaDate(value: Date): string {
  return new Date(value.getTime() + 60 * 60 * 1000).toISOString().slice(0, 10);
}

export function luandaClock(value: Date): string {
  const luanda = new Date(value.getTime() + 60 * 60 * 1000);
  return `${String(luanda.getUTCHours()).padStart(2, "0")}:${String(luanda.getUTCMinutes()).padStart(2, "0")}`;
}

export function luandaDayOfWeek(date: string): number {
  return new Date(`${date}T12:00:00Z`).getUTCDay();
}

/**
 * A `pending` booking only holds its slot until `holdExpiresAt`. Expiring stale
 * holds on read (and before every write) releases overlapping slots without
 * requiring a background worker. Idempotent: only rows still `pending` change.
 */
export async function expirePendingHolds(db: DbClient, now = new Date()): Promise<number> {
  const expired = await db.booking.findMany({
    where: { status: "pending", holdExpiresAt: { not: null, lte: now } },
    select: { id: true },
  });
  if (expired.length === 0) return 0;

  const ids: string[] = [];
  for (const booking of expired) {
    // Conditional update: a booking confirmed between the read and this write is kept.
    const { count } = await db.booking.updateMany({
      where: { id: booking.id, status: "pending" },
      data: { status: "expired", holdExpiresAt: null },
    });
    if (count > 0) ids.push(booking.id);
  }
  if (ids.length === 0) return 0;

  await db.bookingStatusHistory.createMany({
    data: ids.map((bookingId) => ({
      bookingId,
      fromStatus: "pending",
      toStatus: "expired",
      note: "Reserva expirada por falta de confirmação.",
    })),
  });
  await db.outboxEvent.createMany({
    data: ids.map((bookingId) => ({
      aggregateType: "booking",
      aggregateId: bookingId,
      eventType: "booking.expired",
      payload: { bookingId },
    })),
  });
  return ids.length;
}

/**
 * Interval conflict that respects hold expiry: confirmed work always blocks,
 * `pending` only blocks while its hold is still alive. The interval comparison
 * is part of the same `where`, so a hold never blocks unrelated hours.
 */
export async function findBookingConflict(
  db: DbClient,
  input: { providerId: string; startsAt: Date; endsAt: Date; excludeBookingId?: string; now?: Date },
) {
  return db.booking.findFirst({
    where: {
      providerId: input.providerId,
      ...(input.excludeBookingId ? { id: { not: input.excludeBookingId } } : {}),
      startsAt: { lt: input.endsAt },
      endsAt: { gt: input.startsAt },
      OR: [
        { status: { in: BLOCKING_STATUSES } },
        { status: "pending", holdExpiresAt: { gt: input.now ?? new Date() } },
      ],
    },
    select: { id: true },
  });
}

/** Weekly window, working exception and time blocks for the booking interval. */
async function assertWithinSchedule(db: DbClient, providerId: string, startsAt: Date, endsAt: Date) {
  const date = luandaDate(startsAt);
  if (luandaDate(endsAt) !== date) throw Errors.bookingOutsideSchedule();

  const startTime = luandaClock(startsAt);
  const endTime = luandaClock(endsAt);

  const [schedules, exception, blocks] = await Promise.all([
    db.schedule.findMany({
      where: { providerId, dayOfWeek: luandaDayOfWeek(date), isActive: true },
      select: { startTime: true, endTime: true },
    }),
    db.scheduleException.findUnique({
      where: { providerId_date: { providerId, date: new Date(`${date}T00:00:00Z`) } },
    }),
    db.timeBlock.findMany({
      where: { providerId, startsAt: { lt: endsAt }, endsAt: { gt: startsAt } },
      select: { id: true },
    }),
  ]);

  if (exception?.isWorking === false) throw Errors.bookingDayOff();
  if (blocks.length > 0) throw Errors.bookingTimeBlocked();

  const windows =
    exception?.isWorking && exception.startTime && exception.endTime
      ? [{ startTime: exception.startTime, endTime: exception.endTime }]
      : schedules;
  const insideWindow = windows.some(
    (window) => startTime >= window.startTime && endTime <= window.endTime,
  );
  if (!insideWindow) throw Errors.bookingOutsideSchedule();
}

/** A booking can only target an approved professional who works at the salon. */
export async function assertBookingAvailability(
  db: DbClient,
  input: {
    providerId: string;
    startsAt: Date;
    endsAt: Date;
    excludeBookingId?: string;
    now?: Date;
  },
) {
  const provider = await db.provider.findUnique({
    where: { id: input.providerId },
    include: { user: { select: { isVerified: true } }, locations: true },
  });
  if (
    !provider ||
    !provider.isVerified ||
    !provider.user.isVerified ||
    !provider.modalities.includes("salon")
  ) {
    throw Errors.providerNotBookable();
  }

  // Serialise concurrent writes for the same professional so two requests cannot
  // both pass the conflict check and create overlapping bookings.
  if (typeof (db as { $queryRaw?: unknown }).$queryRaw === "function") {
    await (db as { $queryRaw: (...args: unknown[]) => Promise<unknown> }).$queryRaw`SELECT 1 FROM "Provider" WHERE id = ${input.providerId}::uuid FOR UPDATE`;
  }
  await assertWithinSchedule(db, provider.id, input.startsAt, input.endsAt);
  if (await findBookingConflict(db, input)) throw Errors.slotUnavailable();
  return provider;
}

function normalize(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase();
}

export type ServiceAreaProvider = {
  city: string;
  neighborhood: string;
  latitude: unknown;
  longitude: unknown;
  serviceRadiusKm: number;
  locations: { label: string; latitude: unknown; longitude: unknown }[];
};

export type AreaPoint = { latitude: unknown; longitude: unknown };

/** Nearest distance in km from the provider (own address or any zone) to a point. */
export function providerDistanceToAreaKm(provider: ServiceAreaProvider, area: AreaPoint): number {
  const points = [
    { latitude: provider.latitude, longitude: provider.longitude },
    ...provider.locations.map((location) => ({
      latitude: location.latitude,
      longitude: location.longitude,
    })),
  ];
  return Math.min(
    ...points.map((point) =>
      distanceKm(
        Number(point.latitude),
        Number(point.longitude),
        Number(area.latitude),
        Number(area.longitude),
      ),
    ),
  );
}

/**
 * A professional covers a client neighbourhood when it shares the city and
 * either lists the neighbourhood (own address or `ProviderLocation` label) or
 * is within `serviceRadiusKm` of its coordinates. With the same city but no
 * coordinates for the neighbourhood, `requireEvidence` decides whether the city
 * match alone is enough: booking validation accepts it (cannot refine), while
 * request matching requires a listed neighbourhood or coordinates so providers
 * from other neighbourhoods are not invited.
 */
export function isCoveredByProvider(
  provider: ServiceAreaProvider,
  target: { city: string; neighborhood: string },
  area: AreaPoint | null,
  options: { requireEvidence?: boolean } = {},
): boolean {
  if (normalize(provider.city) !== normalize(target.city)) return false;

  const labelled = [provider.neighborhood, ...provider.locations.map((location) => location.label)];
  if (labelled.some((label) => normalize(label) === normalize(target.neighborhood))) return true;
  if (!area) return options.requireEvidence ? false : true;
  return providerDistanceToAreaKm(provider, area) <= provider.serviceRadiusKm;
}

/**
 * Service-area check for bookings that carry a client location (accepted
 * proposals). A direct salon booking happens at the professional's own address,
 * so the contract has no client zone to compare and this rule is not applied.
 */
export async function assertServiceArea(
  db: DbClient,
  provider: ServiceAreaProvider,
  target: { city: string; neighborhood: string },
) {
  if (normalize(provider.city) !== normalize(target.city)) throw Errors.bookingOutsideServiceArea();

  const labelled = [provider.neighborhood, ...provider.locations.map((location) => location.label)];
  if (labelled.some((label) => normalize(label) === normalize(target.neighborhood))) return;

  const area = await findAreaCoordinates(db, target.neighborhood);
  if (!area) return;
  if (providerDistanceToAreaKm(provider, area) > provider.serviceRadiusKm) {
    throw Errors.bookingOutsideServiceArea();
  }
}

/** Coordinates of a neighbourhood used to refine the city-level area match. */
export async function findAreaCoordinates(
  db: DbClient,
  neighborhood: string,
): Promise<{ latitude: unknown; longitude: unknown } | null> {
  const area = await db.geoLocation.findFirst({
    where: {
      name: { equals: neighborhood, mode: "insensitive" },
      latitude: { not: null },
      longitude: { not: null },
    },
    select: { latitude: true, longitude: true },
  });
  if (!area || area.latitude === null || area.longitude === null) return null;
  return area;
}

const MINUTES_PER_DAY = 24 * 60;

function clockToMinutes(clock: string): number {
  const [hours, minutes] = clock.split(":").map(Number);
  return hours * 60 + minutes;
}

/**
 * Date-level availability used by request matching: the professional works that
 * day (weekly window or working exception), it is not a day off and at least
 * one minute of a working window remains outside the time blocks. The desired
 * request date has no start time, so this is the strongest check possible
 * before a proposal is sent.
 */
export async function isAvailableOnDate(
  db: DbClient,
  providerId: string,
  date: string,
): Promise<boolean> {
  const dateValue = new Date(`${date}T00:00:00Z`);
  // Luanda is UTC+1 year-round, so local midnight is 23:00 UTC of the day before.
  const dayStart = new Date(`${date}T00:00:00Z`).getTime() - 60 * 60 * 1000;
  const dayEnd = dayStart + MINUTES_PER_DAY * 60 * 1000;

  const [schedules, exception, blocks] = await Promise.all([
    db.schedule.findMany({
      where: { providerId, dayOfWeek: luandaDayOfWeek(date), isActive: true },
      select: { startTime: true, endTime: true },
    }),
    db.scheduleException.findUnique({
      where: { providerId_date: { providerId, date: dateValue } },
      select: { isWorking: true, startTime: true, endTime: true },
    }),
    db.timeBlock.findMany({
      where: { providerId, startsAt: { lt: new Date(dayEnd) }, endsAt: { gt: new Date(dayStart) } },
      select: { startsAt: true, endsAt: true },
    }),
  ]);

  if (exception?.isWorking === false) return false;
  const windows =
    exception?.isWorking && exception.startTime && exception.endTime
      ? [{ startTime: exception.startTime, endTime: exception.endTime }]
      : schedules;
  if (windows.length === 0) return false;

  const blocked = blocks
    .map((block) => ({
      start: (Math.max(block.startsAt.getTime(), dayStart) - dayStart) / 60_000,
      end: (Math.min(block.endsAt.getTime(), dayEnd) - dayStart) / 60_000,
    }))
    .filter((interval) => interval.end > interval.start);

  return windows.some((window) => {
    const start = clockToMinutes(window.startTime);
    const end = clockToMinutes(window.endTime);
    const blockedMinutes = blocked.reduce(
      (sum, interval) =>
        sum + Math.max(0, Math.min(end, interval.end) - Math.max(start, interval.start)),
      0,
    );
    return end - start - blockedMinutes > 0;
  });
}
