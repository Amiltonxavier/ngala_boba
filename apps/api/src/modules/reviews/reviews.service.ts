import { Injectable, Inject } from "@nestjs/common";
import { CreateReviewInput } from "@ngala/contracts";
import { PrismaService } from "../../prisma/prisma.service";
import { Errors } from "../../common/errors";
import { AuthUser } from "../../common/auth.guard";
import { findPage, PaginationQuery } from "../../common/pagination";
import { NotificationsService } from "../notifications/notifications.service";

@Injectable()
export class ReviewsService {
  constructor(
    @Inject(PrismaService) private readonly prisma: PrismaService,
    @Inject(NotificationsService) private readonly notifications: NotificationsService,
  ) {}

  async create(user: AuthUser, input: CreateReviewInput) {
    const booking = await this.prisma.booking.findUnique({ where: { id: input.bookingId } });
    if (!booking || booking.customerId !== user.id || !booking.providerId) throw Errors.reviewNotEligible();
    if (booking.status !== "completed") throw Errors.reviewNotEligible();
    if (await this.prisma.review.findUnique({ where: { bookingId: booking.id } })) {
      throw Errors.reviewAlreadyExists();
    }

    const review = await this.prisma.$transaction(async (tx) => {
      const created = await tx.review.create({
        data: {
          bookingId: booking.id,
          customerId: user.id,
          providerId: booking.providerId!,
          rating: input.rating,
          comment: input.comment,
        },
      });
      await tx.auditLog.create({
        data: {
          actorId: user.id,
          action: "review.created",
          entityType: "review",
          entityId: created.id,
          metadata: { bookingId: booking.id, rating: input.rating },
        },
      });
      const provider = await tx.provider.findUniqueOrThrow({ where: { id: booking.providerId! } });
      await this.notifications.notify(tx, {
        userId: provider.userId,
        actorId: user.id,
        type: "review_received",
        title: "Nova avaliação",
        body: `Recebeste uma avaliação de ${input.rating} estrelas.`,
        data: { reviewId: created.id },
        dedupeKey: `review_received:${created.id}:${provider.userId}`,
      });
      return created;
    });
    return review;
  }

  listForProvider(providerId: string, pagination: PaginationQuery) {
    return findPage(
      pagination,
      (args) =>
        this.prisma.review.findMany({
          where: { providerId },
          orderBy: [{ createdAt: "desc" }, { id: "desc" }],
          include: { customer: { select: { fullName: true } } },
          ...args,
        }),
      () => this.prisma.review.count({ where: { providerId } }),
    );
  }
}
