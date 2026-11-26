import { Injectable, Inject } from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";
import { Errors } from "../../common/errors";
import { findPage, PaginationQuery } from "../../common/pagination";

@Injectable()
export class NotificationsService {
  constructor(@Inject(PrismaService) private readonly prisma: PrismaService) {}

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
