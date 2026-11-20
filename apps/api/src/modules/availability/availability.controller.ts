import { Body, Controller, Get, Param, Post, Query, Inject } from "@nestjs/common";
import { availabilityQuerySchema, dateSchema, timeSchema } from "@ngala/contracts";
import { z } from "zod";
import { Protected } from "../../common/roles.decorator";
import { AuthUser } from "../../common/auth.guard";
import { CurrentUser } from "../../common/current-user.decorator";
import { ZodValidationPipe } from "../../common/zod-validation.pipe";
import { AvailabilityService } from "./availability.service";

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
  schedules(@Query("providerId") providerId: string) {
    return this.availability.listSchedules(providerId);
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
    @Param("providerId") providerId: string,
    @Query("serviceId") serviceId: string,
    @Query("date") date: string,
  ) {
    return this.availability.getSlots(providerId, serviceId, dateSchema.parse(date));
  }
}
