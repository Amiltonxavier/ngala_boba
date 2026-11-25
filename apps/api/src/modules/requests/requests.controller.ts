import { Body, Controller, Get, Param, Post, Inject } from "@nestjs/common";
import { createProposalSchema, createServiceRequestSchema, CreateProposalInput, CreateServiceRequestInput } from "@ngala/contracts";
import { Protected } from "../../common/roles.decorator";
import { AuthUser } from "../../common/auth.guard";
import { CurrentUser } from "../../common/current-user.decorator";
import { ZodValidationPipe } from "../../common/zod-validation.pipe";
import { RequestsService } from "./requests.service";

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
  mine(@CurrentUser() user: AuthUser) {
    return this.requests.listMine(user);
  }

  @Get("requests/inbox")
  @Protected("provider")
  inbox(@CurrentUser() user: AuthUser) {
    return this.requests.listForProvider(user);
  }

  @Get("requests/:id")
  @Protected("customer", "provider", "admin")
  get(@CurrentUser() user: AuthUser, @Param("id") id: string) {
    return this.requests.get(user, id);
  }

  @Post("requests/:id/proposals")
  @Protected("provider")
  propose(
    @CurrentUser() user: AuthUser,
    @Param("id") id: string,
    @Body(new ZodValidationPipe(createProposalSchema)) body: CreateProposalInput,
  ) {
    return this.requests.createProposal(user, id, body);
  }

  @Post("proposals/:id/accept")
  @Protected("customer")
  accept(@CurrentUser() user: AuthUser, @Param("id") id: string) {
    return this.requests.acceptProposal(user, id);
  }

  @Post("proposals/:id/reject")
  @Protected("customer")
  reject(@CurrentUser() user: AuthUser, @Param("id") id: string) {
    return this.requests.rejectProposal(user, id);
  }
}
