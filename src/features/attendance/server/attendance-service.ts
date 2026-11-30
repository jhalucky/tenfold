import { Prisma } from "@prisma/client";
import type { TenantUser } from "@/features/auth/server/session";
import { annotateDay, type AssignmentWithShift } from "@/features/shifts/server/annotate";
import { withAudit } from "@/lib/audit/with-audit";
import { formatDateOnly, parseDateOnly } from "@/lib/dates";
import { getTenantDb } from "@/lib/db";
import { getRequestIp } from "@/lib/request";
import { assertCan, can, PermissionError } from "@/lib/permissions/can";
import { addMonths, formatHours, localDateKey, monthDateKeys } from "@/lib/time";
import {
  firstIn,
  lastOut,
  nextPunchType,
  pairPunches,
  workedMs,
} from "./pairs";
import { attendanceRate, monthAttendanceSlices } from "./stats";

export class NeedsSiteError extends Error {
  constructor() {
    super("Add a site before using web punch");
    this.name = "NeedsSiteError";
  }
}

export async function ensureSelfEmployee(
  user: TenantUser,
  ip: string | null,
  timeZone: string,
) {
  const db = getTenantDb(user.organizationId);
  const linked = await db.employee.findFirst({
    where: { userId: user.id },
  });
  if (linked) {
    if (!linked.deletedAt && linked.status === "ACTIVE") {
      return linked;
    }
    return restoreSelfEmployee(user, linked, ip);
  }

  if (user.email) {
    const byEmail = await db.employee.findFirst({
      where: { email: user.email, deletedAt: null },
    });
    if (byEmail) {
      await withAudit(
        { organizationId: user.organizationId, actorUserId: user.id, ip },
        async (tx) => {
          await tx.employee.update(byEmail.id, {
            userId: user.id,
          });
          const after = await tx.employee.findFirst({ where: { id: byEmail.id } });
          return {
            result: after ?? byEmail,
            action: "UPDATE" as const,
            entityType: "Employee",
            entityId: byEmail.id,
            before: byEmail,
            after,
          };
        },
      );
      const updated = await db.employee.findFirst({ where: { id: byEmail.id } });
      if (!updated) {
        throw new Error("Employee profile missing");
      }
      return updated;
    }
  }

  const site = await db.site.findFirst({ orderBy: { createdAt: "asc" } });
  if (!site) {
    throw new NeedsSiteError();
  }

  const today = parseDateOnly(localDateKey(new Date(), timeZone));
  try {
    return await withAudit(
      { organizationId: user.organizationId, actorUserId: user.id, ip },
      async (tx) => {
        const created = await tx.employee.create({
          employeeCode: `U-${user.id.slice(-6).toUpperCase()}`,
          fullName: user.name,
          phone: "00000000",
          email: user.email,
          userId: user.id,
          joinDate: today,
          status: "ACTIVE",
        });
        await tx.assignment.create({
          employeeId: created.id,
          siteId: site.id,
          designation: user.role === "OWNER" ? "Owner" : "Team member",
          effectiveFrom: today,
        });
        return {
          result: created,
          action: "CREATE" as const,
          entityType: "Employee",
          entityId: created.id,
          before: null,
          after: created,
        };
      },
    );
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      const existing = await db.employee.findFirst({
        where: { userId: user.id },
      });
      if (existing) {
        if (!existing.deletedAt && existing.status === "ACTIVE") {
          return existing;
        }
        return restoreSelfEmployee(user, existing, ip);
      }
    }
    throw error;
  }
}

async function restoreSelfEmployee(
  user: TenantUser,
  employee: { id: string },
  ip: string | null,
) {
  const db = getTenantDb(user.organizationId);
  await withAudit(
    { organizationId: user.organizationId, actorUserId: user.id, ip },
    async (tx) => {
      const before = await tx.employee.findFirst({ where: { id: employee.id } });
      await tx.employee.update(employee.id, {
        deletedAt: null,
        deletedByUserId: null,
        status: "ACTIVE",
        userId: user.id,
      });
      const after = await tx.employee.findFirst({ where: { id: employee.id } });
      return {
        result: after ?? before,
        action: "UPDATE" as const,
        entityType: "Employee",
        entityId: employee.id,
        before,
        after,
      };
    },
  );
  const restored = await db.employee.findFirst({ where: { id: employee.id } });
  if (!restored) {
    throw new Error("Employee profile missing");
  }
  return restored;
}

export async function getPunchBoard(
  user: TenantUser,
  year: number,
  month: number,
) {
  assertCan(user, "attendance:read", { organizationId: user.organizationId });
  const db = getTenantDb(user.organizationId);
  const organization = await db.organization.findCurrent();
  if (!organization) {
    throw new Error("Organization not found");
  }
  const timeZone = organization.timezone;
  const employee = await ensureSelfEmployee(
    user,
    await getRequestIp(),
    timeZone,
  );
  const punches = await db.punch.findMany({
    where: { employeeId: employee.id },
    orderBy: { punchedAt: "asc" },
  });
  const byDay = new Map<string, typeof punches>();
  for (const punch of punches) {
    const key = localDateKey(punch.punchedAt, timeZone);
    const list = byDay.get(key) ?? [];
    list.push(punch);
    byDay.set(key, list);
  }
  const keys = monthDateKeys(year, month);
  const next = addMonths(year, month, 1);
  const holidays = await db.holiday.findMany({
    where: {
      date: {
        gte: parseDateOnly(keys[0] ?? `${year}-01-01`),
        lt: parseDateOnly(
          `${next.year}-${String(next.month).padStart(2, "0")}-01`,
        ),
      },
    },
  });
  const holidayByDate = new Map(
    holidays.map((holiday) => [formatDateOnly(holiday.date), holiday.name]),
  );
  const assignments = await db.shiftAssignment.findMany({
    where: {
      employeeId: employee.id,
      effectiveFrom: { lt: parseDateOnly(
        `${next.year}-${String(next.month).padStart(2, "0")}-01`,
      ) },
      OR: [
        { effectiveTo: null },
        { effectiveTo: { gt: parseDateOnly(keys[0] ?? `${year}-01-01`) } },
      ],
    },
    include: { shift: true },
    orderBy: { effectiveFrom: "asc" },
  }) as unknown as AssignmentWithShift[];
  const todayKey = localDateKey(new Date(), timeZone);
  const now = new Date();
  const days = keys.map((date) => {
    const dayPunches = byDay.get(date) ?? [];
    const pairs = pairPunches(dayPunches);
    const isToday = date === todayKey;
    const countable = isToday ? pairs : pairs.filter((pair) => pair.outAt);
    const hoursMs = countable.length === 0 ? 0 : workedMs(countable, now);
    const holidayName = holidayByDate.get(date) ?? null;
    const arrival = firstIn(pairs);
    const rules = annotateDay(
      date,
      holidayName,
      arrival,
      Math.floor(hoursMs / 60_000),
      assignments,
      timeZone,
    );
    return {
      date,
      isToday,
      arrival,
      leaving: lastOut(pairs),
      hoursMs,
      hoursLabel: pairs.length === 0 ? "—" : formatHours(hoursMs),
      open: pairs.some((pair) => !pair.outAt),
      holidayName,
      kind: rules.kind,
      scheduledMinutes: rules.scheduledMinutes,
      lateMinutes: rules.lateMinutes,
      overtimeMinutes: rules.overtimeMinutes,
      shiftName: rules.shiftName,
      overtimeMultiplierBps: rules.overtimeMultiplierBps,
    };
  });
  const todayPunches = byDay.get(todayKey) ?? [];
  const todayPairs = pairPunches(todayPunches);
  const lastPunch = todayPunches.at(-1);
  const slices = monthAttendanceSlices(
    days.map((day) => ({
      date: day.date,
      holidayName: day.holidayName,
      weekOff: day.kind === "week_off",
      hasPunch: Boolean(day.arrival),
    })),
    todayKey,
  );
  const weekKeys = new Set(
    [...Array(7)].map((_, index) => {
      const date = new Date(`${todayKey}T12:00:00.000Z`);
      date.setUTCDate(date.getUTCDate() - index);
      return date.toISOString().slice(0, 10);
    }),
  );
  const weekHoursMs = days
    .filter((day) => weekKeys.has(day.date))
    .reduce((sum, day) => sum + day.hoursMs, 0);
  const monthHoursMs = days.reduce((sum, day) => sum + day.hoursMs, 0);
  const punchedDays = days.filter((day) => day.arrival).length;
  return {
    employee,
    timeZone,
    nextType: nextPunchType(todayPunches),
    todayKey,
    todayArrival: firstIn(todayPairs),
    lastPunchCoords:
      lastPunch?.lat != null && lastPunch?.lng != null
        ? { lat: lastPunch.lat.toString(), lng: lastPunch.lng.toString() }
        : null,
    days,
    stats: {
      slices,
      attendancePct: attendanceRate(slices),
      weekHoursMs,
      monthHoursMs,
      avgHoursMs: punchedDays === 0 ? 0 : Math.round(monthHoursMs / punchedDays),
      punchedDays,
    },
  };
}

export async function getTeamMonthHours(
  user: TenantUser,
  year: number,
  month: number,
) {
  if (
    !can(user, "attendance:read_team", { organizationId: user.organizationId }) &&
    !can(user, "employee:read", { organizationId: user.organizationId })
  ) {
    throw new PermissionError();
  }
  const db = getTenantDb(user.organizationId);
  const organization = await db.organization.findCurrent();
  if (!organization) {
    throw new Error("Organization not found");
  }
  const timeZone = organization.timezone;
  const keys = monthDateKeys(year, month);
  const start = parseDateOnly(keys[0] ?? `${year}-01-01`);
  const next = addMonths(year, month, 1);
  const end = parseDateOnly(
    `${next.year}-${String(next.month).padStart(2, "0")}-01`,
  );
  const punches = await db.punch.findMany({
    where: {
      punchedAt: { gte: start, lt: end },
    },
    orderBy: { punchedAt: "asc" },
  });
  const byEmployee = new Map<string, typeof punches>();
  for (const punch of punches) {
    const list = byEmployee.get(punch.employeeId) ?? [];
    list.push(punch);
    byEmployee.set(punch.employeeId, list);
  }
  const now = new Date();
  const hours = new Map<string, number>();
  for (const [employeeId, list] of byEmployee) {
    let ms = 0;
    const byDay = new Map<string, typeof list>();
    for (const punch of list) {
      const key = localDateKey(punch.punchedAt, timeZone);
      const dayList = byDay.get(key) ?? [];
      dayList.push(punch);
      byDay.set(key, dayList);
    }
    for (const dayPunches of byDay.values()) {
      ms += workedMs(pairPunches(dayPunches), now);
    }
    hours.set(employeeId, ms);
  }
  return hours;
}

export async function webPunch(
  user: TenantUser,
  ip: string | null,
  coords: { lat: number; lng: number } | null = null,
) {
  assertCan(user, "attendance:punch", { organizationId: user.organizationId });
  const db = getTenantDb(user.organizationId);
  const organization = await db.organization.findCurrent();
  if (!organization) {
    throw new Error("Organization not found");
  }
  const employee = await ensureSelfEmployee(user, ip, organization.timezone);
  const timeZone = organization.timezone;

  return withAudit(
    { organizationId: user.organizationId, actorUserId: user.id, ip },
    async (tx) => {
      const existing = await tx.punch.findMany({
        where: { employeeId: employee.id },
        orderBy: { punchedAt: "asc" },
      });
      const todayKey = localDateKey(new Date(), timeZone);
      const todayPunches = existing.filter(
        (punch) => localDateKey(punch.punchedAt, timeZone) === todayKey,
      );
      const type = nextPunchType(todayPunches);
      const after = await tx.punch.create({
        employeeId: employee.id,
        type,
        punchedAt: new Date(),
        source: "WEB",
        lat: coords ? new Prisma.Decimal(coords.lat.toFixed(6)) : null,
        lng: coords ? new Prisma.Decimal(coords.lng.toFixed(6)) : null,
        ip,
      });
      return {
        result: after,
        action: "CREATE" as const,
        entityType: "AttendancePunch",
        entityId: after.id,
        before: null,
        after,
      };
    },
  );
}
