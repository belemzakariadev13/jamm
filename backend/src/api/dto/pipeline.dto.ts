import { z } from 'zod';

export const createStageSchema = z.object({
  name: z.string().min(1),
  slug: z.string().optional(),
  position: z.number().int().optional(),
  color: z.string().optional(),
});
export type CreateStageDto = z.infer<typeof createStageSchema>;
export const updateStageSchema = createStageSchema.partial();
export type UpdateStageDto = z.infer<typeof updateStageSchema>;

export const createItemSchema = z.object({
  applicationId: z.string().uuid(),
  stageId: z.string().uuid(),
  assignedToId: z.string().uuid().optional(),
  position: z.number().int().optional(),
});
export type CreateItemDto = z.infer<typeof createItemSchema>;
export const updateItemSchema = createItemSchema.partial();
export type UpdateItemDto = z.infer<typeof updateItemSchema>;

export const moveItemSchema = z.object({
  toStageId: z.string().uuid(),
  position: z.number().int().optional(),
  meta: z.record(z.string(), z.any()).optional(),
});
export type MoveItemDto = z.infer<typeof moveItemSchema>;
