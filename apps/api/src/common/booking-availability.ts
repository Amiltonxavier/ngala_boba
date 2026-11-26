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

/**
 * Service-area check for bookings that carry a client location (accepted
 * proposals). A direct salon booking happens at the professional's own address,
 * so the contract has no client zone to compare and this rule is not applied.
 */
export async function assertServiceArea(
  db: DbClient,
  provider: {
    city: string;
    neighborhood: string;
    latitude: unknown;
    longitude: unknown;
    serviceRadiusKm: number;
    locations: { label: string; latitude: unknown; longitude: unknown }[];
  },
  target: { city: string; neighborhood: string },
) {
  if (normalize(provider.city) !== normalize(target.city)) throw Errors.bookingOutsideServiceArea();

  const labelled = [provider.neighborhood, ...provider.locations.map((location) => location.label)];
  if (labelled.some((label) => normalize(label) === normalize(target.neighborhood))) return;

  const area = await db.geoLocation.findFirst({
    where: {
      name: { equals: target.neighborhood, mode: "insensitive" },
      latitude: { not: null },
      longitude: { not: null },
    },
    select: { latitude: true, longitude: true },
  });
  // Same city but no coordinates for the neighbourhood: cannot refine the check.
  if (area?.latitude === null || area?.latitude === undefined || area.longitude === null) return;

  const points = [
    { latitude: provider.latitude, longitude: provider.longitude },
    ...provider.locations.map((location) => ({
      latitude: location.latitude,
      longitude: location.longitude,
    })),
  ];
  const nearestKm = Math.min(
    ...points.map((point) =>
      distanceKm(
        Number(point.latitude),
        Number(point.longitude),
        Number(area.latitude),
        Number(area.longitude),
      ),
    ),
  );
  if (nearestKm > provider.serviceRadiusKm) throw Errors.bookingOutsideServiceArea();
}
