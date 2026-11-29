import { Prisma } from "@prisma/client";
import type { TenantUser } from "@/features/auth/server/session";
import { withAudit } from "@/lib/audit/with-audit";
import { parseDateOnly } from "@/lib/dates";
import { getTenantDb, prisma } from "@/lib/db";
import { assertCan, can, PermissionError } from "@/lib/permissions/can";
import { hasOverlappingAssignment } from "./assignments";
import { parseCsv, toCsv } from "./csv";
import {
  EMPLOYEE_CSV_HEADERS,
  employeeCsvRowSchema,
  employeeInputSchema,
  employeeListQuerySchema,
  type EmployeeInput,
} from "../schema/employee";

const PAGE_SIZE = 20;

const employeeListInclude = {
  team: true,
  assignments: {
    where: { effectiveTo: null },
    include: { site: true },
    take: 1,
  },
} satisfies Prisma.EmployeeInclude;

const employeeDetailInclude = {
  team: true,
  assignments: {
    include: { site: true },
    orderBy: { effectiveFrom: "desc" },
  },
} satisfies Prisma.EmployeeInclude;

export type EmployeeListItem = Prisma.EmployeeGetPayload<{
  include: typeof employeeListInclude;
}>;

export type EmployeeDetail = Prisma.EmployeeGetPayload<{
  include: typeof employeeDetailInclude;
}>;

export async function listEmployees(
  user: TenantUser,
  rawQuery: Record<string, string | undefined>,
) {
  assertCan(user, "employee:read", { organizationId: user.organizationId });
  const query = employeeListQuerySchema.parse({
    q: rawQuery.q,
    siteId: rawQuery.siteId,
    teamId: rawQuery.teamId,
    status: rawQuery.status,
    page: rawQuery.page,
  });
  const db = getTenantDb(user.organizationId);
  const where: Prisma.EmployeeWhereInput = {
    deletedAt: null,
    ...(query.status ? { status: query.status } : {}),
    ...(query.siteId
      ? {
          assignments: {
            some: {
              siteId: query.siteId,
              effectiveTo: null,
              organizationId: user.organizationId,
            },
          },
        }
      : {}),
    ...(query.teamId ? { teamId: query.teamId } : {}),
    ...(query.q
      ? {
          OR: [
            { fullName: { contains: query.q, mode: "insensitive" } },
            { employeeCode: { contains: query.q, mode: "insensitive" } },
            { phone: { contains: query.q, mode: "insensitive" } },
            { email: { contains: query.q, mode: "insensitive" } },
          ],
        }
      : {}),
  };

  const [items, total] = await Promise.all([
    db.employee.findMany({
      where,
      include: employeeListInclude,
      orderBy: { fullName: "asc" },
      skip: (query.page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }) as Promise<EmployeeListItem[]>,
    db.employee.count({ where }),
  ]);

  return {
    items,
    total,
    page: query.page,
    pageSize: PAGE_SIZE,
    pageCount: Math.max(1, Math.ceil(total / PAGE_SIZE)),
    query,
  };
}

export async function listTeamMembers(user: TenantUser) {
  if (
    !can(user, "attendance:read_team", { organizationId: user.organizationId }) &&
    !can(user, "employee:read", { organizationId: user.organizationId })
  ) {
    throw new PermissionError();
  }
  const db = getTenantDb(user.organizationId);
  return db.employee.findMany({
    where: { deletedAt: null, status: "ACTIVE" },
    include: employeeListInclude,
    orderBy: { fullName: "asc" },
    take: 200,
  }) as Promise<EmployeeListItem[]>;
}

export async function getEmployee(user: TenantUser, id: string) {
  assertCan(user, "employee:read", { organizationId: user.organizationId });
  const db = getTenantDb(user.organizationId);
  return db.employee.findFirst({
    where: { id, deletedAt: null },
    include: employeeDetailInclude,
  }) as Promise<EmployeeDetail | null>;
}

export async function createEmployee(
  user: TenantUser,
  raw: EmployeeInput,
  ip: string | null,
) {
  assertCan(user, "employee:create", { organizationId: user.organizationId });
  const input = employeeInputSchema.parse(raw);

  try {
    return await withAudit(
      { organizationId: user.organizationId, actorUserId: user.id, ip },
      async (db) => {
        await assertSiteInOrg(db, input.siteId);
        if (input.teamId) {
          await assertTeamInOrg(db, input.teamId);
        }
        const after = await db.employee.create({
          employeeCode: input.employeeCode,
          fullName: input.fullName,
          phone: input.phone,
          email: input.email,
          teamId: input.teamId,
          joinDate: parseDateOnly(input.joinDate),
          status: input.status,
        });
        await createAssignment(db, after.id, input);
        return {
          result: after,
          action: "CREATE",
          entityType: "Employee",
          entityId: after.id,
          before: null,
          after,
        };
      },
    );
  } catch (error) {
    throw mapEmployeeError(error);
  }
}

export async function updateEmployee(
  user: TenantUser,
  id: string,
  raw: EmployeeInput,
  ip: string | null,
) {
  assertCan(user, "employee:update", { organizationId: user.organizationId });
  const input = employeeInputSchema.parse(raw);

  try {
    return await withAudit(
      { organizationId: user.organizationId, actorUserId: user.id, ip },
      async (db) => {
        const before = await db.employee.findFirst({
          where: { id, deletedAt: null },
        });
        if (!before) {
          throw new Error("Employee not found");
        }
        if (input.teamId) {
          await assertTeamInOrg(db, input.teamId);
        }
        await db.employee.update(id, {
          employeeCode: input.employeeCode,
          fullName: input.fullName,
          phone: input.phone,
          email: input.email,
          teamId: input.teamId,
          joinDate: parseDateOnly(input.joinDate),
          status: input.status,
        });
        await rotateAssignment(db, id, input);
        const after = await db.employee.findFirst({ where: { id } });
        return {
          result: after,
          action: "UPDATE",
          entityType: "Employee",
          entityId: id,
          before,
          after,
        };
      },
    );
  } catch (error) {
    throw mapEmployeeError(error);
  }
}

export async function softDeleteEmployee(
  user: TenantUser,
  id: string,
  ip: string | null,
) {
  assertCan(user, "employee:delete", { organizationId: user.organizationId });

  return withAudit(
    { organizationId: user.organizationId, actorUserId: user.id, ip },
    async (db) => {
      const before = await db.employee.findFirst({
        where: { id, deletedAt: null },
      });
      if (!before) {
        throw new Error("Employee not found");
      }
      await db.employee.update(id, {
        deletedAt: new Date(),
        deletedByUserId: user.id,
        status: "INACTIVE",
      });
      return {
        result: null,
        action: "DELETE",
        entityType: "Employee",
        entityId: id,
        before,
        after: { ...before, deletedAt: new Date(), status: "INACTIVE" },
      };
    },
  );
}

export async function importEmployeesCsv(
  user: TenantUser,
  csvText: string,
  ip: string | null,
) {
  assertCan(user, "employee:create", { organizationId: user.organizationId });
  const { headers, rows } = parseCsv(csvText);
  const missing = EMPLOYEE_CSV_HEADERS.filter((header) => !headers.includes(header));
  if (missing.length > 0) {
    throw new Error(`Missing columns: ${missing.join(", ")}`);
  }

  const db = getTenantDb(user.organizationId);
  const sites = await db.site.findMany();
  const sitesByName = new Map(sites.map((site) => [site.name.trim().toLowerCase(), site]));

  const errors: string[][] = [];
  const valid: Array<{
    rowNumber: number;
    data: ReturnType<typeof employeeCsvRowSchema.parse>;
    siteId: string;
  }> = [];

  rows.forEach((row, index) => {
    const rowNumber = index + 2;
    const parsed = employeeCsvRowSchema.safeParse(row);
    if (!parsed.success) {
      errors.push([
        String(rowNumber),
        parsed.error.issues.map((issue) => issue.message).join("; "),
      ]);
      return;
    }
    const site = sitesByName.get(parsed.data.site_name.trim().toLowerCase());
    if (!site) {
      errors.push([String(rowNumber), `Unknown site: ${parsed.data.site_name}`]);
      return;
    }
    valid.push({ rowNumber, data: parsed.data, siteId: site.id });
  });

  if (errors.length > 0) {
    return {
      ok: false as const,
      errorCsv: toCsv(["row", "error"], errors),
      errorCount: errors.length,
    };
  }

  await prisma.$transaction(async (tx) => {
    for (const row of valid) {
      await withAudit(
        { organizationId: user.organizationId, actorUserId: user.id, ip },
        async (tenant) => {
          const after = await tenant.employee.create({
            employeeCode: row.data.employee_code,
            fullName: row.data.full_name,
            phone: row.data.phone,
            email: row.data.email,
            joinDate: parseDateOnly(row.data.join_date),
            status: row.data.status,
          });
          await createAssignment(tenant, after.id, {
            siteId: row.siteId,
            designation: row.data.designation,
            effectiveFrom: row.data.effective_from,
          });
          return {
            result: after,
            action: "CREATE",
            entityType: "Employee",
            entityId: after.id,
            before: null,
            after,
          };
        },
        tx,
      );
    }
  });

  return { ok: true as const, imported: valid.length };
}

async function assertTeamInOrg(
  db: ReturnType<typeof getTenantDb>,
  teamId: string,
) {
  const team = await db.team.findFirst({ where: { id: teamId } });
  if (!team) {
    throw new Error("Team not found");
  }
}

async function assertSiteInOrg(
  db: ReturnType<typeof getTenantDb>,
  siteId: string,
) {
  const site = await db.site.findFirst({ where: { id: siteId } });
  if (!site) {
    throw new Error("Site not found");
  }
}

async function createAssignment(
  db: ReturnType<typeof getTenantDb>,
  employeeId: string,
  input: { siteId: string; designation: string; effectiveFrom: string },
) {
  const effectiveFrom = parseDateOnly(input.effectiveFrom);
  const existing = await db.assignment.findMany({ where: { employeeId } });
  if (
    hasOverlappingAssignment(existing, {
      effectiveFrom,
      effectiveTo: null,
    })
  ) {
    throw new Error("Assignment overlaps an existing range");
  }
  return db.assignment.create({
    employeeId,
    siteId: input.siteId,
    designation: input.designation,
    effectiveFrom,
  });
}

async function rotateAssignment(
  db: ReturnType<typeof getTenantDb>,
  employeeId: string,
  input: { siteId: string; designation: string; effectiveFrom: string },
) {
  const current = await db.assignment.findFirst({
    where: { employeeId, effectiveTo: null },
    orderBy: { effectiveFrom: "desc" },
  });
  if (
    current &&
    current.siteId === input.siteId &&
    current.designation === input.designation
  ) {
    return current;
  }
  const effectiveFrom = parseDateOnly(input.effectiveFrom);
  if (current) {
    if (effectiveFrom <= current.effectiveFrom) {
      throw new Error("New assignment must start after the current one");
    }
    await db.assignment.update(current.id, { effectiveTo: effectiveFrom });
  }
  return createAssignment(db, employeeId, input);
}

function mapEmployeeError(error: unknown) {
  if (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === "P2002"
  ) {
    return new Error("Employee code already exists in this organization");
  }
  return error;
}
