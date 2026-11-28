import { z } from "zod";
import { isSupportedCountryCode } from "@/countries";

const timeZones = new Set(Intl.supportedValuesOf("timeZone"));

export const organizationDetailsSchema = z.object({
  name: z.string().trim().min(1).max(200),
  countryCode: z
    .string()
    .length(2)
    .refine(isSupportedCountryCode, "Unsupported country pack"),
  currency: z
    .string()
    .trim()
    .length(3)
    .regex(/^[A-Z]{3}$/),
  timezone: z.string().refine((value) => timeZones.has(value), "Unknown timezone"),
  locale: z.enum(["en", "hi"]),
});

export type OrganizationDetailsInput = z.infer<typeof organizationDetailsSchema>;
