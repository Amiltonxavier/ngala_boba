import { Injectable, Inject } from "@nestjs/common";
import { CreateSupportTicketInput, UpdateSupportTicketInput } from "@ngala/contracts";
import { PrismaService } from "../../prisma/prisma.service";
import { Errors } from "../../common/errors";
import { AuthUser } from "../../common/auth.guard";
import { findPage, PaginationQuery } from "../../common/pagination";

@Injectable()
export class SupportService {
  constructor(@Inject(PrismaService) private readonly prisma: PrismaService) {}

  create(user: AuthUser, input: CreateSupportTicketInput) {
    return this.prisma.supportTicket.create({
      data: {
        userId: user.id,
        subject: input.subject,
        description: input.description,
        status: "open",
      },
      select: { id: true, subject: true, description: true, status: true, createdAt: true },
    });
  }

  list(status: string | undefined, pagination: PaginationQuery) {
    const where = status ? { status } : {};
    return findPage(
      pagination,
      (args) =>
        this.prisma.supportTicket.findMany({
          where,
          include: { user: { select: { fullName: true, email: true } } },
          orderBy: [{ createdAt: "desc" }, { id: "desc" }],
          ...args,
        }),
      () => this.prisma.supportTicket.count({ where }),
    );
  }

  async get(id: string) {
    const ticket = await this.prisma.supportTicket.findUnique({
      where: { id },
      include: { user: { select: { fullName: true, email: true } } },
    });
    if (!ticket) throw Errors.notFound("Denúncia");
    return ticket;
  }

  async update(actor: AuthUser, id: string, input: UpdateSupportTicketInput) {
    const ticket = await this.prisma.supportTicket.findUnique({
      where: { id },
      select: { id: true, status: true },
    });
    if (!ticket) throw Errors.notFound("Denúncia");

    const note = input.note ?? null;
    const decided = input.status === "resolved" || input.status === "rejected";
    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.supportTicket.update({
        where: { id },
        data: {
          status: input.status,
          resolutionNote: note,
          resolvedAt: decided ? new Date() : null,
        },
        include: { user: { select: { fullName: true, email: true } } },
      });
      await tx.auditLog.create({
        data: {
          actorId: actor.id,
          action: `ticket.${input.status}`,
          entityType: "support_ticket",
          entityId: id,
          metadata: { from: ticket.status, to: input.status, note },
        },
      });
      return updated;
    });
  }
}
