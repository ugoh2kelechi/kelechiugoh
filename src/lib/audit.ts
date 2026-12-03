import { AuditAction, Prisma } from "@prisma/client";
import { headers } from "next/headers";
import { createHash } from "node:crypto";
import { db } from "@/lib/db";

export async function audit(input: {
  actorId?: string | null;
  action: AuditAction;
  entity: string;
  entityId?: string;
  before?: Prisma.InputJsonValue;
  after?: Prisma.InputJsonValue;
  metadata?: Prisma.InputJsonValue;
}) {
  const headersList = await headers();
  const rawIp = headersList.get("x-forwarded-for")?.split(",")[0]?.trim();
  return db.auditLog.create({
    data: {
      ...input,
      ipHash: rawIp ? createHash("sha256").update(rawIp).digest("hex") : undefined,
    },
  });
}
