import { Injectable, Inject } from "@nestjs/common";
import { generateSlots } from "@ngala/shared";
import { dateSchema, timeSchema } from "@ngala/contracts";
import { PrismaService } from "../../prisma/prisma.service";
import { Errors } from "../../common/errors";
import { combineLuandaDateTime } from "@ngala/shared";

@Injectable()
export class AvailabilityService {
  constructor(@Inject(PrismaService) private readonly prisma: PrismaService) {}

  listSchedules(providerId: string) {
    return this.prisma.schedule.findMany({
      where: { providerId, isActive: true },
      orderBy: [{ dayOfWeek: "asc" }, { startTime: "asc" }],
    });
  }

  async setSchedule(
    userId: string,
    providerId: string,
    input: { dayOfWeek: number; startTime: string; endTime: string },
  ) {
    const provider = await this.prisma.provider.findUniqueOrThrow({ where: { id: providerId } });
    if (provider.userId !== userId) throw Errors.forbidden();
    if (input.dayOfWeek < 0 || input.dayOfWeek > 6 || input.startTime >= input.endTime) {
      throw Errors.invalidSchedule("O horário de fim tem de ser posterior ao de início.");
    }
    return this.prisma.schedule.upsert({
      where: {
        providerId_dayOfWeek_startTime: {
          providerId,
          dayOfWeek: input.dayOfWeek,
          startTime: input.startTime,
        },
      },
      create: { providerId, ...input },
      update: { endTime: input.endTime, isActive: true },
    });
  }

  async getSlots(providerId: string, serviceId: string, date: string) {
    const parsedDate = dateSchema.parse(date);
    const dayOfWeek = new Date(`${parsedDate}T12:00:00Z`).getUTCDay();

    const [service, schedules, exceptions, bookings, blocks] = await Promise.all([
      this.prisma.service.findUnique({ where: { id: serviceId } }),
      this.prisma.schedule.findMany({ where: { providerId, dayOfWeek, isActive: true } }),
      this.prisma.scheduleException.findUnique({
        where: { providerId_date: { providerId, date: new Date(`${parsedDate}T00:00:00Z`) } },
      }),
      this.prisma.booking.findMany({
        where: {
          providerId,
          status: { in: ["pending", "confirmed", "in_progress"] },
          startsAt: { lt: combineLuandaDateTime(parsedDate, "23:59") },
          endsAt: { gt: combineLuandaDateTime(parsedDate, "00:00") },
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
    if (!service || service.providerId !== providerId || service.organizationId || !service.modalities.includes("salon")) throw Errors.notFound("Serviço");
    const provider = await this.prisma.provider.findUnique({ where: { id: providerId }, include: { user: { select: { isVerified: true } } } });
    if (!provider?.isVerified || !provider.user.isVerified) throw Errors.notFound("Profissional");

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

    return windows.flatMap((window) =>
      generateSlots({
        windowStart: timeSchema.parse(window.startTime),
        windowEnd: timeSchema.parse(window.endTime),
        durationMinutes: service.durationMinutes,
        booked,
      }),
    );
  }

  private toLuandaClock(value: Date): string {
    const luanda = new Date(value.getTime() + 60 * 60 * 1000);
    return `${String(luanda.getUTCHours()).padStart(2, "0")}:${String(luanda.getUTCMinutes()).padStart(2, "0")}`;
  }
}
