import { z } from "zod";

export const riskLevelSchema = z.enum([
  "normal",
  "vigilance_renforcee",
  "deconseille_sauf_raison",
  "formellement_deconseille"
]);

export const vigilanceMapItemSchema = z.object({
  iso2: z.string().regex(/^[A-Z]{2}$/),
  name_fr: z.string().min(1),
  risk_level: riskLevelSchema,
  last_updated: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  advice_url: z.string().min(1),
  zone_risks: z
    .array(
      z.object({
        label: z.string().min(1),
        risk_level: riskLevelSchema
      })
    )
    .optional(),
  has_mixed_risks: z.boolean().optional(),
  zone_map_image_url: z.string().url().optional()
});

export const vigilanceMapResponseSchema = z.object({
  data: z.array(vigilanceMapItemSchema),
  meta: z.object({
    generated_at: z.string().datetime(),
    source: z.string().url().optional()
  })
});

export type VigilanceMapItemDto = z.infer<typeof vigilanceMapItemSchema>;
export type VigilanceMapResponseDto = z.infer<typeof vigilanceMapResponseSchema>;
