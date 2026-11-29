import { suggestedFixedHolidays } from "@/countries/in/holidays";
import type { TenantUser } from "@/features/auth/server/session";
import { withAudit } from "@/lib/audit/with-audit";
import { formatDateOnly, parseDateOnly } from "@/lib/dates";
import { getTenantDb } from "@/lib/db";
import { assertCan } from "@/lib/permissions/can";

export async function listHolidays(user: TenantUser, year: number) {
  assertCan(user, "holiday:read", { organizationId: user.organizationId });
  const db = getTenantDb(user.organizationId);
  const start = parseDateOnly(`${year}-01-01`);
  const end = parseDateOnly(`${year + 1}-01-01`);
  return db.holiday.findMany({
    where: {
      date: {
        gte: start,
        lt: end,
      },
    },
    orderBy: { date: "asc" },
  });
}

export async function addHoliday(
  user: TenantUser,
  input: { date: string; name: string },
  ip: string | null,
) {
  assertCan(user, "holiday:manage", { organizationId: user.organizationId });
  return withAudit(
    { organizationId: user.organizationId, actorUserId: user.id, ip },
    async (db) => {
      const after = await db.holiday.create({
        date: parseDateOnly(input.date),
        name: input.name.trim(),
      });
      return {
        result: after,
        action: "CREATE",
        entityType: "Holiday",
        entityId: after.id,
        before: null,
        after,
      };
    },
  );
}

export async function importSuggestedHolidays(
  user: TenantUser,
  year: number,
  ip: string | null,
  locale: "en" | "hi",
) {
  assertCan(user, "holiday:manage", { organizationId: user.organizationId });
  const existing = await listHolidays(user, year);
  const existingKeys = new Set(
    existing.map((row) => formatDateOnly(row.date)),
  );
  for (const holiday of suggestedFixedHolidays) {
    const date = `${year}-${String(holiday.month).padStart(2, "0")}-${String(holiday.day).padStart(2, "0")}`;
    if (existingKeys.has(date)) {
      continue;
    }
    await addHoliday(
      user,
      { date, name: locale === "hi" ? holiday.nameHi : holiday.nameEn },
      ip,
    );
  }
}

export async function deleteHoliday(user: TenantUser, id: string, ip: string | null) {
  assertCan(user, "holiday:manage", { organizationId: user.organizationId });
  return withAudit(
    { organizationId: user.organizationId, actorUserId: user.id, ip },
    async (db) => {
      const before = await db.holiday.findFirst({ where: { id } });
      await db.holiday.delete(id);
      return {
        result: null,
        action: "DELETE",
        entityType: "Holiday",
        entityId: id,
        before,
        after: null,
      };
    },
  );
}
