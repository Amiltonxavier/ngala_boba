import { Injectable, Inject } from "@nestjs/common";
import { CreateReviewInput } from "@ngala/contracts";
import { PrismaService } from "../../prisma/prisma.service";
import { Errors } from "../../common/errors";
import { AuthUser } from "../../common/auth.guard";

@Injectable()
export class ReviewsService {
  constructor(@Inject(PrismaService) private readonly prisma: PrismaService) {}

  async create(user: AuthUser, input: CreateReviewInput) {
    const booking = await this.prisma.booking.findUnique({ where: { id: input.bookingId } });
    if (!booking || booking.customerId !== user.id || !booking.providerId) throw Errors.reviewNotEligible();
    if (booking.status !== "completed") throw Errors.reviewNotEligible();
    if (await this.prisma.review.findUnique({ where: { bookingId: booking.id } })) {
      throw new Error("Esta reserva já foi avaliada.");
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
      await tx.notification.create({
        data: {
          userId: (await tx.provider.findUniqueOrThrow({ where: { id: booking.providerId! } })).userId,
          type: "review_received",
          title: "Nova avaliação",
          body: `Recebeste uma avaliação de ${input.rating} estrelas.`,
          data: { reviewId: created.id },
          deliveries: { create: [{ channel: "database" }] },
        },
      });
      return created;
    });
    return review;
  }

  listForProvider(providerId: string) {
    return this.prisma.review.findMany({
      where: { providerId },
      orderBy: { createdAt: "desc" },
      include: { customer: { select: { fullName: true } } },
    });
  }
}
