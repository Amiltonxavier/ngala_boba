import { Injectable, Inject } from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";
import { Errors } from "../../common/errors";
import { findPage, PaginationQuery } from "../../common/pagination";
import { Prisma } from "../../generated/prisma/client";

type NotificationClient = Pick<Prisma.TransactionClient, "notification">;

export interface NotifyInput {
  userId: string;
  /** The user who caused the event; an actor never receives its own notification. */
  actorId?: string;
  type: string;
  title: string;
  body: string;
  data?: Prisma.InputJsonValue;
  /** Deterministic event key; a repeated key keeps the first notification only. */
  dedupeKey?: string;
}

@Injectable()
export class NotificationsService {
  constructor(@Inject(PrismaService) private readonly prisma: PrismaService) {}

  /**
   * Single creation point for in-app notifications. It never notifies the actor,
   * and a repeated `dedupeKey` (retry, double submit) is silently ignored.
   */
  async notify(client: NotificationClient, input: NotifyInput) {
    if (input.actorId && input.actorId === input.userId) return null;
    try {
      return await client.notification.create({
        data: {
          userId: input.userId,
          dedupeKey: input.dedupeKey ?? null,
          type: input.type,
          title: input.title,
          body: input.body,
          data: input.data,
          deliveries: { create: [{ channel: "database" }] },
        },
      });
    } catch (error) {
      if (
        input.dedupeKey &&
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2002"
      ) {
        return null;
      }
      throw error;
    }
  }

  list(userId: string, pagination: PaginationQuery) {
    return findPage(
      pagination,
      (args) =>
        this.prisma.notification.findMany({
          where: { userId },
          orderBy: [{ createdAt: "desc" }, { id: "desc" }],
          ...args,
        }),
      () => this.prisma.notification.count({ where: { userId } }),
    );
  }

  async markRead(userId: string, id: string) {
    const result = await this.prisma.notification.updateMany({
      where: { id, userId },
      data: { isRead: true },
    });
    if (result.count === 0) throw Errors.notFound("Notificação");
    return result;
  }

  unreadCount(userId: string) {
    return this.prisma.notification.count({ where: { userId, isRead: false } });
  }
}
