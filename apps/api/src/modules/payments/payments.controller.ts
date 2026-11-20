import { Body, Controller, Get, Post, Req, Inject } from "@nestjs/common";
import { Request } from "express";
import { createPaymentSchema, CreatePaymentInput } from "@ngala/contracts";
import { Protected } from "../../common/roles.decorator";
import { AuthUser } from "../../common/auth.guard";
import { CurrentUser } from "../../common/current-user.decorator";
import { ZodValidationPipe } from "../../common/zod-validation.pipe";
import { idempotencyKey } from "../../common/idempotency";
import { PaymentsService } from "./payments.service";

@Controller("payments")
export class PaymentsController {
  constructor(@Inject(PaymentsService) private readonly payments: PaymentsService) {}

  @Post()
  @Protected()
  create(
    @CurrentUser() user: AuthUser,
    @Req() request: Request,
    @Body(new ZodValidationPipe(createPaymentSchema)) body: CreatePaymentInput,
  ) {
    return this.payments.create(user, body, idempotencyKey(request));
  }

  @Get("finance")
  @Protected("provider")
  finance(@CurrentUser() user: AuthUser) {
    return this.payments.providerFinance(user.id);
  }
}
