import { Body, Controller, Get, Param, Post, Query, Inject } from "@nestjs/common";
import {
  createProposalSchema,
  createServiceRequestSchema,
  serviceRequestStatusSchema,
  CreateProposalInput,
  CreateServiceRequestInput,
} from "@ngala/contracts";
import { z } from "zod";
import { Protected } from "../../common/roles.decorator";
import { AuthUser } from "../../common/auth.guard";
import { CurrentUser } from "../../common/current-user.decorator";
import { ZodValidationPipe } from "../../common/zod-validation.pipe";
import { paginationQuerySchema } from "../../common/pagination";
import { UuidPipe } from "../../common/uuid.pipe";
import { RequestsService } from "./requests.service";

const listMineQuerySchema = paginationQuerySchema.extend({
  status: serviceRequestStatusSchema.optional(),
});

// Proposals use an opaque compound cursor, so it is not parsed as a UUID here.
const proposalPageQuerySchema = paginationQuerySchema.extend({
  cursor: z.string().max(200).optional(),
});

@Controller()
export class RequestsController {
  constructor(@Inject(RequestsService) private readonly requests: RequestsService) {}

  @Post("requests")
  @Protected("customer")
  create(
    @CurrentUser() user: AuthUser,
    @Body(new ZodValidationPipe(createServiceRequestSchema)) body: CreateServiceRequestInput,
  ) {
    return this.requests.create(user, body);
  }

  @Get("requests")
  @Protected("customer")
  mine(
    @CurrentUser() user: AuthUser,
    @Query(new ZodValidationPipe(listMineQuerySchema)) query: z.infer<typeof listMineQuerySchema>,
  ) {
    return this.requests.listMine(user, query);
  }

  @Get("requests/inbox")
  @Protected("provider")
  inbox(
    @CurrentUser() user: AuthUser,
    @Query(new ZodValidationPipe(paginationQuerySchema)) query: z.infer<typeof paginationQuerySchema>,
  ) {
    return this.requests.listForProvider(user, query);
  }

  @Get("proposals")
  @Protected("provider")
  proposals(
    @CurrentUser() user: AuthUser,
    @Query(new ZodValidationPipe(proposalPageQuerySchema)) query: z.infer<typeof proposalPageQuerySchema>,
  ) {
    return this.requests.listProposals(user, query);
  }

  @Get("requests/:id")
  @Protected("customer", "provider", "admin")
  get(@CurrentUser() user: AuthUser, @Param("id", UuidPipe) id: string) {
    return this.requests.get(user, id);
  }

  @Get("requests/:id/proposals")
  @Protected("customer", "provider", "admin")
  requestProposals(
    @CurrentUser() user: AuthUser,
    @Param("id", UuidPipe) id: string,
    @Query(new ZodValidationPipe(proposalPageQuerySchema)) query: z.infer<typeof proposalPageQuerySchema>,
  ) {
    return this.requests.listRequestProposals(user, id, query);
  }

  @Post("requests/:id/proposals")
  @Protected("provider")
  propose(
    @CurrentUser() user: AuthUser,
    @Param("id", UuidPipe) id: string,
    @Body(new ZodValidationPipe(createProposalSchema)) body: CreateProposalInput,
  ) {
    return this.requests.createProposal(user, id, body);
  }

  @Post("proposals/:id/accept")
  @Protected("customer")
  accept(@CurrentUser() user: AuthUser, @Param("id", UuidPipe) id: string) {
    return this.requests.acceptProposal(user, id);
  }

  @Post("proposals/:id/reject")
  @Protected("customer")
  reject(@CurrentUser() user: AuthUser, @Param("id", UuidPipe) id: string) {
    return this.requests.rejectProposal(user, id);
  }

  @Post("requests/:id/close")
  @Protected("customer", "admin")
  close(@CurrentUser() user: AuthUser, @Param("id", UuidPipe) id: string) {
    return this.requests.close(user, id);
  }
}
