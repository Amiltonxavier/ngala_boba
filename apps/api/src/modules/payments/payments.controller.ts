import { Body, Controller, Param, Patch, Post, Req, Inject } from "@nestjs/common";
import { Request } from "express";
import {
  createPaymentSchema,
  failPaymentSchema,
  CreatePaymentInput,
  FailPaymentInput,
} from "@ngala/contracts";
import { Protected } from "../../common/roles.decorator";
import { AuthUser } from "../../common/auth.guard";
import { CurrentUser } from "../../common/current-user.decorator";
import { ZodValidationPipe } from "../../common/zod-validation.pipe";
import { idempotencyKey } from "../../common/idempotency";
import { UuidPipe } from "../../common/uuid.pipe";
import { PaymentsService } from "./payments.service";

@Controller("payments")
export class PaymentsController {
  constructor(@Inject(PaymentsService) private readonly payments: PaymentsService) {}

  @Post()
  @Protected("customer")
  create(
    @CurrentUser() user: AuthUser,
    @Req() request: Request,
    @Body(new ZodValidationPipe(createPaymentSchema)) body: CreatePaymentInput,
  ) {
    return this.payments.create(user, body, idempotencyKey(request));
  }

  @Patch(":id/confirm")
  @Protected("provider", "admin")
  confirm(@CurrentUser() user: AuthUser, @Param("id", UuidPipe) id: string) {
    return this.payments.confirm(id, user);
  }

  @Patch(":id/fail")
  @Protected("provider", "admin")
  fail(
    @CurrentUser() user: AuthUser,
    @Param("id", UuidPipe) id: string,
    @Body(new ZodValidationPipe(failPaymentSchema)) body: FailPaymentInput,
  ) {
    return this.payments.fail(id, user, body.reason);
  }
}
