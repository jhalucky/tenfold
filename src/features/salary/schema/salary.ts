import { z } from "zod";

export const salaryLineKindSchema = z.enum(["EARNING", "DEDUCTION"]);

export const salaryLineSchema = z.object({
  kind: salaryLineKindSchema,
  name: z.string().trim().min(1).max(80),
  monthlyRupees: z.string().trim().min(1),
});

export const salaryStructureInputSchema = z.object({
  employeeId: z.string().min(1),
  effectiveFrom: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  expectedHoursPerMonth: z
    .string()
    .trim()
    .optional()
    .transform((value) => (value ? value : undefined)),
  lines: z.array(salaryLineSchema).min(1),
});

export type SalaryStructureInput = z.infer<typeof salaryStructureInputSchema>;
