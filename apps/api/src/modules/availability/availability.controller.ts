import { Body, Controller, Delete, Get, Param, Patch, Post, Query, Inject } from "@nestjs/common";
import {
  availabilityQuerySchema,
  dateSchema,
  scheduleExceptionInputSchema,
  ScheduleExceptionInput,
  timeBlockInputSchema,
  TimeBlockInput,
  weeklyScheduleInputSchema,
  weeklyScheduleUpdateSchema,
  WeeklyScheduleInput,
  WeeklyScheduleUpdateInput,
} from "@ngala/contracts";
import { z } from "zod";
import { Protected } from "../../common/roles.decorator";
import { AuthUser } from "../../common/auth.guard";
import { CurrentUser } from "../../common/current-user.decorator";
import { ZodValidationPipe } from "../../common/zod-validation.pipe";
import { UuidPipe } from "../../common/uuid.pipe";
import { AvailabilityService } from "./availability.service";

const schedulesQuerySchema = z.object({ providerId: z.uuid() });
const legacySlotsQuerySchema = z.object({ serviceId: z.uuid(), date: dateSchema });
const bookingSlotsQuerySchema = z.object({ date: dateSchema });

@Controller("availability")
export class AvailabilityController {
  constructor(@Inject(AvailabilityService) private readonly availability: AvailabilityService) {}

  @Get("schedules")
  @Protected("provider", "admin")
  schedules(
    @CurrentUser() user: AuthUser,
    @Query(new ZodValidationPipe(schedulesQuerySchema)) query: z.infer<typeof schedulesQuerySchema>,
  ) {
    return this.availability.listSchedules(user.id, user.role, query.providerId);
  }

  @Post("schedules")
  @Protected("provider")
  createSchedule(
    @CurrentUser() user: AuthUser,
    @Body(new ZodValidationPipe(weeklyScheduleInputSchema)) body: WeeklyScheduleInput,
  ) {
    const { providerId, ...input } = body;
    return this.availability.createSchedule(user.id, providerId, input);
  }

  @Patch("schedules/:scheduleId")
  @Protected("provider")
  updateSchedule(
    @CurrentUser() user: AuthUser,
    @Param("scheduleId", UuidPipe) scheduleId: string,
    @Body(new ZodValidationPipe(weeklyScheduleUpdateSchema)) body: WeeklyScheduleUpdateInput,
  ) {
    return this.availability.updateSchedule(user.id, scheduleId, body);
  }

  @Delete("schedules/:scheduleId")
  @Protected("provider")
  removeSchedule(@CurrentUser() user: AuthUser, @Param("scheduleId", UuidPipe) scheduleId: string) {
    return this.availability.removeSchedule(user.id, scheduleId);
  }

  @Get("exceptions")
  @Protected("provider", "admin")
  exceptions(
    @CurrentUser() user: AuthUser,
    @Query(new ZodValidationPipe(schedulesQuerySchema)) query: z.infer<typeof schedulesQuerySchema>,
  ) {
    return this.availability.listExceptions(user.id, user.role, query.providerId);
  }

  @Post("exceptions")
  @Protected("provider")
  setException(
    @CurrentUser() user: AuthUser,
    @Body(new ZodValidationPipe(scheduleExceptionInputSchema)) body: ScheduleExceptionInput,
  ) {
    const { providerId, ...input } = body;
    return this.availability.setException(user.id, providerId, input);
  }

  @Delete("exceptions/:exceptionId")
  @Protected("provider")
  removeException(
    @CurrentUser() user: AuthUser,
    @Param("exceptionId", UuidPipe) exceptionId: string,
  ) {
    return this.availability.removeException(user.id, exceptionId);
  }

  @Get("blocks")
  @Protected("provider", "admin")
  blocks(
    @CurrentUser() user: AuthUser,
    @Query(new ZodValidationPipe(schedulesQuerySchema)) query: z.infer<typeof schedulesQuerySchema>,
  ) {
    return this.availability.listBlocks(user.id, user.role, query.providerId);
  }

  @Post("blocks")
  @Protected("provider")
  createBlock(
    @CurrentUser() user: AuthUser,
    @Body(new ZodValidationPipe(timeBlockInputSchema)) body: TimeBlockInput,
  ) {
    const { providerId, ...input } = body;
    return this.availability.createBlock(user.id, providerId, input);
  }

  @Delete("blocks/:blockId")
  @Protected("provider")
  removeBlock(@CurrentUser() user: AuthUser, @Param("blockId", UuidPipe) blockId: string) {
    return this.availability.removeBlock(user.id, blockId);
  }

  @Get("slots")
  slots(@Query(new ZodValidationPipe(availabilityQuerySchema)) query: z.infer<typeof availabilityQuerySchema>) {
    return this.availability.getSlots(query.providerId, query.serviceId, query.date);
  }

  @Get("bookings/:bookingId/slots")
  @Protected("customer", "provider", "admin")
  slotsForBooking(
    @CurrentUser() user: AuthUser,
    @Param("bookingId", UuidPipe) bookingId: string,
    @Query(new ZodValidationPipe(bookingSlotsQuerySchema)) query: z.infer<typeof bookingSlotsQuerySchema>,
  ) {
    return this.availability.getSlotsForBooking(user.id, user.role, bookingId, query.date);
  }

  @Get(":providerId/availability")
  legacySlots(
    @Param("providerId", UuidPipe) providerId: string,
    @Query(new ZodValidationPipe(legacySlotsQuerySchema)) query: z.infer<typeof legacySlotsQuerySchema>,
  ) {
    return this.availability.getSlots(providerId, query.serviceId, query.date);
  }
}
