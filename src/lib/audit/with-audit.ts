import { Prisma, type AuditAction } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import { getDb, type PrismaLike, type TenantDb } from "@/lib/db/tenant";

const SENSITIVE_KEYS = new Set([
  "passwordHash",
  "password_hash",
  "password",
  "AUTH_SECRET",
]);

export function redactAuditJson(value: unknown): Prisma.InputJsonValue | null {
  if (value === undefined) {
    return null;
  }
  return JSON.parse(
    JSON.stringify(value, (key, nested) => {
      if (SENSITIVE_KEYS.has(key)) {
        return undefined;
      }
      return nested as unknown;
    }),
  ) as Prisma.InputJsonValue;
}

export type AuditActor = {
  organizationId: string;
  actorUserId: string;
  ip?: string | null;
};

export type AuditMutationResult<T> = {
  result: T;
  action: AuditAction;
  entityType: string;
  entityId: string;
  before: unknown;
  after: unknown;
};

export async function withAudit<T>(
  actor: AuditActor,
  mutate: (tx: TenantDb, raw: PrismaLike) => Promise<AuditMutationResult<T>>,
  client: PrismaLike = prisma,
): Promise<T> {
  const run = async (tx: PrismaLike) => {
    const db = getDb(actor.organizationId, tx);
    const { result, action, entityType, entityId, before, after } =
      await mutate(db, tx);
    const beforeJson = redactAuditJson(before);
    const afterJson = redactAuditJson(after);
    await db.auditLog.create({
      organizationId: actor.organizationId,
      actorUserId: actor.actorUserId,
      action,
      entityType,
      entityId,
      before: beforeJson === null ? Prisma.JsonNull : beforeJson,
      after: afterJson === null ? Prisma.JsonNull : afterJson,
      ip: actor.ip ?? null,
    });
    return result;
  };

  if ("$transaction" in client) {
    return client.$transaction((tx) => run(tx));
  }

  return run(client);
}
