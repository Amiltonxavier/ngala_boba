import { z } from "zod";

/** Entity whose public fields a share link exposes. */
export const shareKindSchema = z.enum(["provider", "request"]);
export type ShareKind = z.infer<typeof shareKindSchema>;

export const createShareLinkSchema = z.object({
  kind: shareKindSchema,
  targetId: z.uuid(),
});
export type CreateShareLinkInput = z.infer<typeof createShareLinkSchema>;

export const listShareLinksQuerySchema = z.object({
  kind: shareKindSchema,
  targetId: z.uuid(),
});
export type ListShareLinksQuery = z.infer<typeof listShareLinksQuerySchema>;
