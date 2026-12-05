import { Injectable, Inject } from "@nestjs/common";
import { combineLuandaDateTime, filterPastSlots, generateSlots } from "@ngala/shared";
import {
  dateSchema,
  ScheduleExceptionInput,
  timeSchema,
  TimeBlockInput,
  WeeklyScheduleInput,
  WeeklyScheduleUpdateInput,
} from "@ngala/contracts";
import { PrismaService } from "../../prisma/prisma.service";
import { Errors } from "../../common/errors";
import { expirePendingHolds } from "../../common/booking-availability";

type ScheduleTimes = { startTime: string; endTime: string };

@Injectable()
export class AvailabilityService {
  constructor(@Inject(PrismaService) private readonly prisma: PrismaService) {}

  async listSchedules(userId: string, role: string, providerId: string) {
    await this.requireProviderAccess(userId, role, providerId);
    return this.prisma.schedule.findMany({
      where: { providerId, isActive: true },
      orderBy: [{ dayOfWeek: "asc" }, { startTime: "asc" }],
    });
  }

  async createSchedule(userId: string, providerId: string, input: Omit<WeeklyScheduleInput, "providerId">) {
    await this.requireOwnedProvider(userId, providerId);
    this.assertTimes(input.startTime, input.endTime);

    const duplicate = await this.prisma.schedule.findFirst({
      where: { providerId, dayOfWeek: input.dayOfWeek, startTime: input.startTime },
    });
    if (duplicate) throw Errors.scheduleAlreadyExists();
    await this.assertNoOverlap(providerId, input.dayOfWeek, input.startTime, input.endTime);

    return this.prisma.schedule.create({ data: { providerId, ...input } });
  }

  async updateSchedule(
    userId: string,
    scheduleId: string,
    input: WeeklyScheduleUpdateInput,
  ) {
    const schedule = await this.prisma.schedule.findFirst({ where: { id: scheduleId } });
    if (!schedule) throw Errors.notFound("Horário");
    await this.requireOwnedProvider(userId, schedule.providerId);

    const next = {
      dayOfWeek: input.dayOfWeek ?? schedule.dayOfWeek,
      startTime: input.startTime ?? schedule.startTime,
      endTime: input.endTime ?? schedule.endTime,
    };
    this.assertTimes(next.startTime, next.endTime);

    const duplicate = await this.prisma.schedule.findFirst({
      where: {
        providerId: schedule.providerId,
        dayOfWeek: next.dayOfWeek,
        startTime: next.startTime,
        id: { not: schedule.id },
      },
    });
    if (duplicate) throw Errors.scheduleAlreadyExists();
    await this.assertNoOverlap(schedule.providerId, next.dayOfWeek, next.startTime, next.endTime, schedule.id);

    return this.prisma.schedule.update({ where: { id: schedule.id }, data: next });
  }

  async removeSchedule(userId: string, scheduleId: string) {
    const schedule = await this.prisma.schedule.findFirst({ where: { id: scheduleId } });
    if (!schedule) throw Errors.notFound("Horário");
    await this.requireOwnedProvider(userId, schedule.providerId);

    const { count } = await this.prisma.schedule.deleteMany({ where: { id: schedule.id } });
    if (count === 0) throw Errors.notFound("Horário");
    return { id: schedule.id, deleted: true };
  }

  async listExceptions(userId: string, role: string, providerId: string) {
    await this.requireProviderAccess(userId, role, providerId);
    return this.prisma.scheduleException.findMany({
      where: { providerId },
      orderBy: [{ date: "asc" }, { id: "asc" }],
    });
  }

  async setException(userId: string, providerId: string, input: Omit<ScheduleExceptionInput, "providerId">) {
    await this.requireOwnedProvider(userId, providerId);

    if (input.isWorking) {
      if (!input.startTime || !input.endTime) {
        throw Errors.invalidScheduleException(
          "Uma excepção de trabalho precisa da hora de início e de fim.",
        );
      }
      this.assertTimes(input.startTime, input.endTime);
    } else if (input.startTime || input.endTime) {
      throw Errors.invalidScheduleException(
        "Um dia não útil não pode ter horas de trabalho.",
      );
    }

    const date = new Date(`${input.date}T00:00:00.000Z`);
    const data = {
      isWorking: input.isWorking,
      startTime: input.isWorking ? input.startTime : null,
      endTime: input.isWorking ? input.endTime : null,
    };
    return this.prisma.scheduleException.upsert({
      where: { providerId_date: { providerId, date } },
      create: { providerId, date, ...data },
      update: data,
    });
  }

  async removeException(userId: string, exceptionId: string) {
    const exception = await this.prisma.scheduleException.findFirst({ where: { id: exceptionId } });
    if (!exception) throw Errors.notFound("Excepção de horário");
    await this.requireOwnedProvider(userId, exception.providerId);

    const { count } = await this.prisma.scheduleException.deleteMany({ where: { id: exception.id } });
    if (count === 0) throw Errors.notFound("Excepção de horário");
    return { id: exception.id, deleted: true };
  }

  async listBlocks(userId: string, role: string, providerId: string) {
    await this.requireProviderAccess(userId, role, providerId);
    return this.prisma.timeBlock.findMany({
      where: { providerId },
      orderBy: [{ startsAt: "asc" }, { id: "asc" }],
    });
  }

  async createBlock(userId: string, providerId: string, input: Omit<TimeBlockInput, "providerId">) {
    await this.requireOwnedProvider(userId, providerId);

    const startsAt = new Date(input.startsAt);
    const endsAt = new Date(input.endsAt);
    if (startsAt >= endsAt) {
      throw Errors.invalidTimeBlock("O fim do bloqueio tem de ser posterior ao início.");
    }

    return this.prisma.timeBlock.create({
      data: { providerId, startsAt, endsAt, reason: input.reason ?? null },
    });
  }

  async removeBlock(userId: string, blockId: string) {
    const block = await this.prisma.timeBlock.findFirst({ where: { id: blockId } });
    if (!block) throw Errors.notFound("Bloqueio");
    await this.requireOwnedProvider(userId, block.providerId);

    const { count } = await this.prisma.timeBlock.deleteMany({ where: { id: block.id } });
    if (count === 0) throw Errors.notFound("Bloqueio");
    return { id: block.id, deleted: true };
  }

  async getSlots(providerId: string, serviceId: string, date: string) {
    const parsedDate = dateSchema.parse(date);
    const service = await this.prisma.service.findUnique({ where: { id: serviceId } });
    if (
      !service ||
      !service.isActive ||
      service.providerId !== providerId ||
      service.organizationId ||
      !service.modalities.includes("salon")
    ) {
      throw Errors.notFound("Serviço");
    }
    return this.buildSlots(providerId, parsedDate, service.durationMinutes);
  }

  /**
   * Slots for rescheduling an existing booking. The grid uses the duration
   * recorded on the booking, so proposal bookings without `serviceId` work,
   * and the booking being moved is excluded from its own conflicts.
   */
  async getSlotsForBooking(userId: string, role: string, bookingId: string, date: string) {
    const parsedDate = dateSchema.parse(date);
    const booking = await this.prisma.booking.findUnique({
      where: { id: bookingId },
      include: { provider: { select: { userId: true } } },
    });
    if (!booking) throw Errors.notFound("Reserva");
    const canManage =
      role === "admin" || booking.customerId === userId || booking.provider?.userId === userId;
    if (!canManage) throw Errors.forbidden();
    if (!booking.providerId) throw Errors.bookingNotReschedulable();

    const durationMinutes = Math.round((booking.endsAt.getTime() - booking.startsAt.getTime()) / 60_000);
    return this.buildSlots(booking.providerId, parsedDate, durationMinutes, booking.id);
  }

  private async buildSlots(
    providerId: string,
    parsedDate: string,
    durationMinutes: number,
    excludeBookingId?: string,
  ) {
    const dayOfWeek = new Date(`${parsedDate}T12:00:00Z`).getUTCDay();
    const now = new Date();
    await expirePendingHolds(this.prisma, now);

    const [schedules, exceptions, bookings, blocks] = await Promise.all([
      this.prisma.schedule.findMany({ where: { providerId, dayOfWeek, isActive: true } }),
      this.prisma.scheduleException.findUnique({
        where: { providerId_date: { providerId, date: new Date(`${parsedDate}T00:00:00Z`) } },
      }),
      this.prisma.booking.findMany({
        where: {
          providerId,
          ...(excludeBookingId ? { id: { not: excludeBookingId } } : {}),
          startsAt: { lt: combineLuandaDateTime(parsedDate, "23:59") },
          endsAt: { gt: combineLuandaDateTime(parsedDate, "00:00") },
          OR: [
            { status: { in: ["confirmed", "in_progress"] } },
            { status: "pending", holdExpiresAt: { gt: now } },
          ],
        },
        select: { startsAt: true, endsAt: true },
      }),
      this.prisma.timeBlock.findMany({
        where: {
          providerId,
          startsAt: { lt: combineLuandaDateTime(parsedDate, "23:59") },
          endsAt: { gt: combineLuandaDateTime(parsedDate, "00:00") },
        },
        select: { startsAt: true, endsAt: true },
      }),
    ]);
    const provider = await this.prisma.provider.findUnique({
      where: { id: providerId },
      include: { user: { select: { isVerified: true } } },
    });
    if (!provider?.isVerified || !provider.user.isVerified || !provider.modalities.includes("salon")) {
      throw Errors.notFound("Profissional");
    }

    if (exceptions?.isWorking === false) return [];
    const windows = exceptions?.isWorking
      ? exceptions.startTime && exceptions.endTime
        ? [{ startTime: exceptions.startTime, endTime: exceptions.endTime }]
        : schedules.map(({ startTime, endTime }) => ({ startTime, endTime }))
      : schedules.map(({ startTime, endTime }) => ({ startTime, endTime }));

    const booked = [...bookings, ...blocks].map((interval) => ({
      start: this.toLuandaClock(interval.startsAt),
      end: this.toLuandaClock(interval.endsAt),
    }));

    const slots = windows.flatMap((window) =>
      generateSlots({
        windowStart: timeSchema.parse(window.startTime),
        windowEnd: timeSchema.parse(window.endTime),
        durationMinutes,
        booked,
      }),
    );
    // Never list today's already-passed starts (30-minute lead), matching the
    // BOOKING_TIME_IN_PAST guard on creation and rescheduling.
    return filterPastSlots(slots, parsedDate, now);
  }

  private async requireOwnedProvider(userId: string, providerId: string) {
    const provider = await this.prisma.provider.findUnique({ where: { id: providerId } });
    if (!provider) throw Errors.notFound("Profissional");
    if (provider.userId !== userId) throw Errors.forbidden();
    return provider;
  }

  private async requireProviderAccess(userId: string, role: string, providerId: string) {
    const provider = await this.prisma.provider.findUnique({ where: { id: providerId } });
    if (!provider) throw Errors.notFound("Profissional");
    if (role !== "admin" && provider.userId !== userId) throw Errors.forbidden();
    return provider;
  }

  private assertTimes(startTime: string, endTime: string) {
    if (startTime >= endTime) {
      throw Errors.invalidSchedule("O horário de fim tem de ser posterior ao de início.");
    }
  }

  private async assertNoOverlap(
    providerId: string,
    dayOfWeek: number,
    startTime: string,
    endTime: string,
    excludeId?: string,
  ) {
    const schedules = await this.prisma.schedule.findMany({
      where: {
        providerId,
        dayOfWeek,
        isActive: true,
        ...(excludeId ? { id: { not: excludeId } } : {}),
      },
      select: { startTime: true, endTime: true },
    });
    const overlaps = schedules.some(
      (schedule) => startTime < schedule.endTime && schedule.startTime < endTime,
    );
    if (overlaps) throw Errors.scheduleOverlap();
  }

  private toLuandaClock(value: Date): string {
    const luanda = new Date(value.getTime() + 60 * 60 * 1000);
    return `${String(luanda.getUTCHours()).padStart(2, "0")}:${String(luanda.getUTCMinutes()).padStart(2, "0")}`;
  }
}
