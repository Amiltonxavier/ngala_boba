import { Body, Controller, Get, Param, Post, Query, Inject } from "@nestjs/common";
import { availabilityQuerySchema, dateSchema, timeSchema } from "@ngala/contracts";
import { z } from "zod";
import { Protected } from "../../common/roles.decorator";
import { AuthUser } from "../../common/auth.guard";
import { CurrentUser } from "../../common/current-user.decorator";
import { ZodValidationPipe } from "../../common/zod-validation.pipe";
import { UuidPipe } from "../../common/uuid.pipe";
import { AvailabilityService } from "./availability.service";

const schedulesQuerySchema = z.object({ providerId: z.uuid() });
const legacySlotsQuerySchema = z.object({ serviceId: z.uuid(), date: dateSchema });

const scheduleSchema = z.object({
  providerId: z.uuid(),
  dayOfWeek: z.number().int().min(0).max(6),
  startTime: timeSchema,
  endTime: timeSchema,
});

@Controller("availability")
export class AvailabilityController {
  constructor(@Inject(AvailabilityService) private readonly availability: AvailabilityService) {}

  @Get("schedules")
  @Protected("provider", "admin")
  schedules(@Query(new ZodValidationPipe(schedulesQuerySchema)) query: z.infer<typeof schedulesQuerySchema>) {
    return this.availability.listSchedules(query.providerId);
  }

  @Post("schedules")
  @Protected("provider")
  setSchedule(
    @CurrentUser() user: AuthUser,
    @Body(new ZodValidationPipe(scheduleSchema)) body: z.infer<typeof scheduleSchema>,
  ) {
    const { providerId, ...input } = body;
    return this.availability.setSchedule(user.id, providerId, input);
  }

  @Get("slots")
  slots(@Query(new ZodValidationPipe(availabilityQuerySchema)) query: z.infer<typeof availabilityQuerySchema>) {
    return this.availability.getSlots(query.providerId, query.serviceId, query.date);
  }

  @Get(":providerId/availability")
  legacySlots(
    @Param("providerId", UuidPipe) providerId: string,
    @Query(new ZodValidationPipe(legacySlotsQuerySchema)) query: z.infer<typeof legacySlotsQuerySchema>,
  ) {
    return this.availability.getSlots(providerId, query.serviceId, query.date);
  }
}
