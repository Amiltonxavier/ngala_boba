import { z } from "zod";
import { idSchema } from "./common";

export const createReviewSchema = z.object({
  bookingId: idSchema,
  rating: z.number().int().min(1).max(5),
  comment: z.string().min(5).max(1000),
});
export type CreateReviewInput = z.infer<typeof createReviewSchema>;
