import { Body, Controller, Get, Param, Patch, Post, Query, Req, Inject } from "@nestjs/common";
import { Request } from "express";
import {
  bookingStatusSchema,
  createBookingSchema,
  dateSchema,
  cancelBookingSchema,
  rescheduleBookingSchema,
  CreateBookingInput,
} from "@ngala/contracts";
import { z } from "zod";
import { Protected } from "../../common/roles.decorator";
import { AuthUser } from "../../common/auth.guard";
import { CurrentUser } from "../../common/current-user.decorator";
import { ZodValidationPipe } from "../../common/zod-validation.pipe";
import { idempotencyKey } from "../../common/idempotency";
import { paginationQuerySchema } from "../../common/pagination";
import { UuidPipe } from "../../common/uuid.pipe";
import { BookingsService } from "./bookings.service";

const listQuery = paginationQuerySchema.extend({
  status: bookingStatusSchema.optional(),
  view: z.enum(["upcoming", "history"]).optional(),
  date: dateSchema.optional(),
});

@Controller("bookings")
export class BookingsController {
  constructor(@Inject(BookingsService) private readonly bookings: BookingsService) {}

  @Post()
  @Protected("customer")
  create(
    @CurrentUser() user: AuthUser,
    @Req() request: Request,
    @Body(new ZodValidationPipe(createBookingSchema)) body: CreateBookingInput,
  ) {
    return this.bookings.create(user, body, idempotencyKey(request));
  }

  @Get()
  @Protected("customer", "provider", "admin")
  list(@CurrentUser() user: AuthUser, @Query(new ZodValidationPipe(listQuery)) query: z.infer<typeof listQuery>) {
    const { status, view, date, ...pagination } = query;
    return this.bookings.list(user, { status, view, date }, pagination);
  }

  @Get("performance")
  @Protected("provider")
  performance(@CurrentUser() user: AuthUser) {
    return this.bookings.performance(user);
  }

  @Get(":id")
  @Protected("customer", "provider", "admin")
  get(@CurrentUser() user: AuthUser, @Param("id", UuidPipe) id: string) {
    return this.bookings.get(user, id);
  }

  @Post(":id/confirm")
  @Protected("provider", "admin")
  confirm(@CurrentUser() user: AuthUser, @Param("id", UuidPipe) id: string) {
    return this.bookings.confirm(id, user);
  }

  @Post(":id/reject")
  @Protected("provider", "admin")
  reject(
    @CurrentUser() user: AuthUser,
    @Param("id", UuidPipe) id: string,
    @Body(new ZodValidationPipe(cancelBookingSchema)) body: z.infer<typeof cancelBookingSchema>,
  ) {
    return this.bookings.reject(id, user, body.reason);
  }

  @Patch(":id/cancel")
  @Protected("customer", "provider", "admin")
  cancel(
    @CurrentUser() user: AuthUser,
    @Param("id", UuidPipe) id: string,
    @Body(new ZodValidationPipe(cancelBookingSchema)) body: z.infer<typeof cancelBookingSchema>,
  ) {
    return this.bookings.cancel(user, id, body.reason);
  }

  @Patch(":id/reschedule")
  @Protected("customer", "provider", "admin")
  reschedule(
    @CurrentUser() user: AuthUser,
    @Param("id", UuidPipe) id: string,
    @Body(new ZodValidationPipe(rescheduleBookingSchema)) body: z.infer<typeof rescheduleBookingSchema>,
  ) {
    return this.bookings.reschedule(user, id, body.date, body.startTime);
  }

  @Post(":id/start")
  @Protected("provider", "admin")
  start(@CurrentUser() user: AuthUser, @Param("id", UuidPipe) id: string) {
    return this.bookings.start(user, id);
  }

  @Post(":id/complete")
  @Protected("provider", "admin")
  complete(@CurrentUser() user: AuthUser, @Param("id", UuidPipe) id: string) {
    return this.bookings.complete(user, id);
  }

  @Post(":id/confirm-completion")
  @Protected("customer", "admin")
  confirmCompletion(@CurrentUser() user: AuthUser, @Param("id", UuidPipe) id: string) {
    return this.bookings.confirmCompletion(user, id);
  }

  @Post(":id/dispute")
  @Protected("customer", "admin")
  dispute(
    @CurrentUser() user: AuthUser,
    @Param("id", UuidPipe) id: string,
    @Body(new ZodValidationPipe(cancelBookingSchema)) body: z.infer<typeof cancelBookingSchema>,
  ) {
    return this.bookings.disputeCompletion(user, id, body.reason);
  }

  @Post(":id/no-show")
  @Protected("provider", "admin")
  noShow(
    @CurrentUser() user: AuthUser,
    @Param("id", UuidPipe) id: string,
    @Body(new ZodValidationPipe(cancelBookingSchema)) body: z.infer<typeof cancelBookingSchema>,
  ) {
    return this.bookings.markNoShow(user, id, body.reason);
  }
}
