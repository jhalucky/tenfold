import type { TenantDb } from "@/lib/db";

export async function replaceTeams(db: TenantDb, names: string[]) {
  const existing = await db.team.findMany();
  const wanted = new Set(names.map((name) => name.toLowerCase()));
  for (const team of existing) {
    if (!wanted.has(team.name.toLowerCase())) {
      await db.employee.updateMany({ teamId: team.id }, { teamId: null });
      await db.team.delete(team.id);
    }
  }
  const remaining = await db.team.findMany();
  const have = new Set(remaining.map((team) => team.name.toLowerCase()));
  for (const name of names) {
    if (!have.has(name.toLowerCase())) {
      await db.team.create({ name });
    }
  }
}
