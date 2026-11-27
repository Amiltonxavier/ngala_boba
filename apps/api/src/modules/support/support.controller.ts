import { Body, Controller, Get, Param, Patch, Post, Query, Inject } from "@nestjs/common";
import { z } from "zod";
import {
  createSupportTicketSchema,
  updateSupportTicketSchema,
  ticketStatusSchema,
  CreateSupportTicketInput,
  UpdateSupportTicketInput,
} from "@ngala/contracts";
import { Protected } from "../../common/roles.decorator";
import { AuthUser } from "../../common/auth.guard";
import { CurrentUser } from "../../common/current-user.decorator";
import { ZodValidationPipe } from "../../common/zod-validation.pipe";
import { paginationQuerySchema } from "../../common/pagination";
import { UuidPipe } from "../../common/uuid.pipe";
import { SupportService } from "./support.service";

@Controller("support-tickets")
export class SupportTicketsController {
  constructor(@Inject(SupportService) private readonly support: SupportService) {}

  @Post()
  @Protected()
  create(
    @CurrentUser() user: AuthUser,
    @Body(new ZodValidationPipe(createSupportTicketSchema)) body: CreateSupportTicketInput,
  ) {
    return this.support.create(user, body);
  }
}

const ticketsQuery = paginationQuerySchema.extend({ status: ticketStatusSchema.optional() });

@Controller("admin/tickets")
@Protected("admin")
export class AdminTicketsController {
  constructor(@Inject(SupportService) private readonly support: SupportService) {}

  @Get()
  list(@Query(new ZodValidationPipe(ticketsQuery)) query: z.infer<typeof ticketsQuery>) {
    const { status, ...pagination } = query;
    return this.support.list(status, pagination);
  }

  @Get(":id")
  get(@Param("id", UuidPipe) id: string) {
    return this.support.get(id);
  }

  @Patch(":id")
  update(
    @CurrentUser() actor: AuthUser,
    @Param("id", UuidPipe) id: string,
    @Body(new ZodValidationPipe(updateSupportTicketSchema)) body: UpdateSupportTicketInput,
  ) {
    return this.support.update(actor, id, body);
  }
}
