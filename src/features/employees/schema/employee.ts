import { z } from "zod";

export const employeeStatusSchema = z.enum(["ACTIVE", "INACTIVE"]);

export const employeeInputSchema = z.object({
  employeeCode: z.string().trim().min(1).max(50),
  fullName: z.string().trim().min(1).max(200),
  phone: z.string().trim().min(8).max(20),
  email: z
    .string()
    .trim()
    .optional()
    .transform((value) => (value ? value : undefined))
    .pipe(z.email().optional()),
  joinDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  status: employeeStatusSchema.default("ACTIVE"),
  siteId: z.string().min(1),
  designation: z.string().trim().min(1).max(100),
  effectiveFrom: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  teamId: z
    .string()
    .optional()
    .transform((value) => (value ? value : null)),
});

export const employeeListQuerySchema = z.object({
  q: z.string().trim().optional().default(""),
  siteId: z.string().optional().default(""),
  teamId: z.string().optional().default(""),
  status: z.enum(["ACTIVE", "INACTIVE", ""]).optional().default(""),
  page: z.coerce.number().int().min(1).default(1),
});

export const EMPLOYEE_CSV_HEADERS = [
  "employee_code",
  "full_name",
  "phone",
  "email",
  "join_date",
  "status",
  "site_name",
  "designation",
  "effective_from",
] as const;

export const employeeCsvRowSchema = z.object({
  employee_code: z.string().trim().min(1).max(50),
  full_name: z.string().trim().min(1).max(200),
  phone: z.string().trim().min(8).max(20),
  email: z
    .string()
    .trim()
    .optional()
    .transform((value) => (value ? value : undefined))
    .pipe(z.email().optional()),
  join_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  status: employeeStatusSchema.optional().default("ACTIVE"),
  site_name: z.string().trim().min(1),
  designation: z.string().trim().min(1).max(100),
  effective_from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

export type EmployeeInput = z.infer<typeof employeeInputSchema>;
