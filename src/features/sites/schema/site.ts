import { z } from "zod";

export const siteInputSchema = z.object({
  name: z.string().trim().min(1).max(200),
  address: z.string().trim().min(1).max(500),
  lat: z.coerce.number().min(-90).max(90),
  lng: z.coerce.number().min(-180).max(180),
  geofenceRadiusM: z.coerce.number().int().min(10).max(50_000),
  timezone: z
    .string()
    .trim()
    .optional()
    .transform((value) => (value ? value : undefined)),
});

export type SiteInput = z.infer<typeof siteInputSchema>;
