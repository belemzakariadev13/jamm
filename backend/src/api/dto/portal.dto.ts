import { z } from 'zod';

export const createPortalSchema = z.object({
  title: z.string().min(1),
  slug: z.string().min(1),
  description: z.string().optional(),
  heroImageUrl: z.string().optional(),
  ctaText: z.string().optional(),
  ctaUrl: z.string().optional(),
  formConfig: z.record(z.string(), z.any()).optional(),
  settings: z.record(z.string(), z.any()).optional(),
  visibility: z.string().optional(),
  isActive: z.boolean().optional(),
});

export type CreatePortalDto = z.infer<typeof createPortalSchema>;
export const updatePortalSchema = createPortalSchema.partial();
export type UpdatePortalDto = z.infer<typeof updatePortalSchema>;
