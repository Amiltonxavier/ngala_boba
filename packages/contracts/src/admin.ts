import { z } from "zod";

export const moderateServiceSchema = z.object({ isActive: z.boolean() }).strict();
export type ModerateServiceInput = z.infer<typeof moderateServiceSchema>;

export const updateRoleSchema = z.object({ role: z.enum(["customer", "provider", "admin"]) }).strict();
export type UpdateRoleInput = z.infer<typeof updateRoleSchema>;

export const reviewVerificationSchema = z
  .object({
    status: z.enum(["approved", "rejected"]),
    note: z.string().trim().min(3).max(500).optional(),
  })
  .superRefine((value, ctx) => {
    if (value.status === "rejected" && !value.note) {
      ctx.addIssue({
        code: "custom",
        path: ["note"],
        message: "Indica o motivo da rejeição.",
      });
    }
  });
export type ReviewVerificationInput = z.infer<typeof reviewVerificationSchema>;

export const categoryFormSchema = z.object({
  name: z.string().trim().min(2).max(80),
  isActive: z.boolean(),
});
export type CategoryFormInput = z.infer<typeof categoryFormSchema>;
