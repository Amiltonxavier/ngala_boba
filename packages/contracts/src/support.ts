import { z } from "zod";

export const ticketStatusSchema = z.enum(["open", "in_review", "resolved", "rejected"]);
export type TicketStatus = z.infer<typeof ticketStatusSchema>;

export const createSupportTicketSchema = z
  .object({
    subject: z.string().trim().min(3).max(160),
    description: z.string().trim().min(10).max(4000),
  })
  .strict();
export type CreateSupportTicketInput = z.infer<typeof createSupportTicketSchema>;

export const updateSupportTicketSchema = z
  .object({
    status: ticketStatusSchema,
    note: z.string().trim().min(3).max(500).optional(),
  })
  .strict()
  .superRefine((value, ctx) => {
    if ((value.status === "resolved" || value.status === "rejected") && !value.note) {
      ctx.addIssue({
        code: "custom",
        path: ["note"],
        message: "Indica a decisão tomada sobre a denúncia.",
      });
    }
  });
export type UpdateSupportTicketInput = z.infer<typeof updateSupportTicketSchema>;
