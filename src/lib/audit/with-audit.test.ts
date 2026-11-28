import { describe, expect, it } from "vitest";
import { redactAuditJson, withAudit } from "./with-audit";

type AuditRow = {
  action: string;
  entityType: string;
  entityId: string;
  before: unknown;
  after: unknown;
};

function createFakeClient() {
  const auditLogs: AuditRow[] = [];
  let shouldFail = false;

  const tx = {
    auditLog: {
      create: async ({ data }: { data: AuditRow }) => {
        auditLogs.push(data);
        return data;
      },
    },
    site: {
      create: async ({ data }: { data: { name: string } }) => {
        if (shouldFail) {
          throw new Error("constraint failed");
        }
        return { id: "site-1", name: data.name };
      },
      updateMany: async ({ data }: { data: { name: string } }) => {
        if (shouldFail) {
          throw new Error("constraint failed");
        }
        return { count: 1, name: data.name };
      },
      deleteMany: async () => {
        if (shouldFail) {
          throw new Error("constraint failed");
        }
        return { count: 1 };
      },
    },
  };

  return {
    auditLogs,
    failNext() {
      shouldFail = true;
    },
    $transaction: async (fn: (inner: typeof tx) => Promise<unknown>) => fn(tx),
    ...tx,
  };
}

const actor = {
  organizationId: "org-a",
  actorUserId: "user-1",
  ip: "127.0.0.1",
};

describe("withAudit", () => {
  it("logs create, update, and delete in the same transaction", async () => {
    const client = createFakeClient();

    await withAudit(
      actor,
      async (db) => {
        const created = await db.site.create({
          name: "HQ",
          address: "1 Main",
          lat: 0,
          lng: 0,
          geofenceRadiusM: 50,
        } as never);
        return {
          result: created,
          action: "CREATE",
          entityType: "Site",
          entityId: created.id,
          before: null,
          after: created,
        };
      },
      client as never,
    );

    await withAudit(
      actor,
      async (db) => {
        await db.site.update("site-1", { name: "Plant" });
        return {
          result: null,
          action: "UPDATE",
          entityType: "Site",
          entityId: "site-1",
          before: { name: "HQ" },
          after: { name: "Plant" },
        };
      },
      client as never,
    );

    await withAudit(
      actor,
      async (db) => {
        await db.site.delete("site-1");
        return {
          result: null,
          action: "DELETE",
          entityType: "Site",
          entityId: "site-1",
          before: { name: "Plant" },
          after: null,
        };
      },
      client as never,
    );

    expect(client.auditLogs.map((row) => row.action)).toEqual([
      "CREATE",
      "UPDATE",
      "DELETE",
    ]);
  });

  it("writes no audit row when the mutation throws", async () => {
    const client = createFakeClient();
    client.failNext();

    await expect(
      withAudit(
        actor,
        async (db) => {
          const created = await db.site.create({
            name: "HQ",
            address: "1 Main",
            lat: 0,
            lng: 0,
            geofenceRadiusM: 50,
          } as never);
          return {
            result: created,
            action: "CREATE",
            entityType: "Site",
            entityId: created.id,
            before: null,
            after: created,
          };
        },
        client as never,
      ),
    ).rejects.toThrow("constraint failed");

    expect(client.auditLogs).toHaveLength(0);
  });
});

describe("redactAuditJson", () => {
  it("strips password hashes", () => {
    expect(
      redactAuditJson({ email: "a@b.com", passwordHash: "secret" }),
    ).toEqual({ email: "a@b.com" });
  });
});
