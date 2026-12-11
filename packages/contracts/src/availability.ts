import { z } from "zod";
import { dateSchema, idSchema, timeSchema } from "./common";

/**
 * One slot of the availability grid. The API returns objects, not plain
 * strings, so consumers must check `available` before offering `start`.
 */
export const availabilitySlotSchema = z.object({
  start: timeSchema,
  end: timeSchema,
  available: z.boolean(),
});
export type AvailabilitySlot = z.infer<typeof availabilitySlotSchema>;

export const weeklyScheduleInputSchema = z.object({
  providerId: idSchema,
  dayOfWeek: z.number().int().min(0).max(6),
  startTime: timeSchema,
  endTime: timeSchema,
}).strict();
export type WeeklyScheduleInput = z.infer<typeof weeklyScheduleInputSchema>;

export const weeklyScheduleUpdateSchema = z.object({
  dayOfWeek: z.number().int().min(0).max(6).optional(),
  startTime: timeSchema.optional(),
  endTime: timeSchema.optional(),
}).strict().refine((value) => Object.keys(value).length > 0, {
  message: "Indica pelo menos um campo a actualizar.",
});
export type WeeklyScheduleUpdateInput = z.infer<typeof weeklyScheduleUpdateSchema>;

export const scheduleExceptionInputSchema = z.object({
  providerId: idSchema,
  date: dateSchema,
  isWorking: z.boolean().default(false),
  startTime: timeSchema.nullish(),
  endTime: timeSchema.nullish(),
}).strict();
export type ScheduleExceptionInput = z.infer<typeof scheduleExceptionInputSchema>;

export const timeBlockInputSchema = z.object({
  providerId: idSchema,
  startsAt: z.iso.datetime(),
  endsAt: z.iso.datetime(),
  reason: z.string().trim().max(200).optional(),
}).strict();
export type TimeBlockInput = z.infer<typeof timeBlockInputSchema>;

export const timeBlockFormSchema = z.object({
  date: dateSchema,
  fullDay: z.boolean(),
  startTime: timeSchema,
  endTime: timeSchema,
  reason: z.string().trim().max(200).optional(),
});
export type TimeBlockFormInput = z.infer<typeof timeBlockFormSchema>;

export const availabilityFormSchema = z.object({
  scheduleDay: z.number().int().min(0).max(6),
  scheduleStart: timeSchema,
  scheduleEnd: timeSchema,
  exceptionDate: z.string().trim(),
  exceptionWorking: z.boolean(),
  exceptionStart: timeSchema,
  exceptionEnd: timeSchema,
  zoneId: z.string().nullable(),
});
export type AvailabilityFormInput = z.infer<typeof availabilityFormSchema>;
