import { randomUUID } from "node:crypto";
import type { Prisma } from "@/generated/prisma/client";
import { db } from "./db";

export type AuditEntry = {
  action: string;
  outcome?: "success" | "failure" | "denied";
  actor?: { id: string; role?: string | null } | null;
  targetType?: string;
  targetId?: string;
  metadata?: Prisma.InputJsonObject;
  headers?: Headers;
};

/** Jangan pernah mengisi metadata dengan sandi, token, cookie, atau body mentah. */
export async function audit({ action, outcome = "success", actor, targetType, targetId, metadata, headers }: AuditEntry) {
  try {
    await db.auditLog.create({
      data: {
        action,
        outcome,
        actorId: actor?.id,
        actorRole: actor ? (actor.role ?? "participant") : "guest",
        targetType,
        targetId: targetId?.slice(0, 64),
        ip: headers?.get("cf-connecting-ip")?.slice(0, 45),
        userAgent: headers?.get("user-agent")?.slice(0, 300),
        requestId: headers?.get("cf-ray")?.slice(0, 64) ?? randomUUID(),
        metadata,
      },
    });
  } catch (e) {
    console.error("Gagal menulis log audit", action, (e as Error).message);
  }
}

export function maskEmail(email: unknown) {
  if (typeof email !== "string" || !email.includes("@")) return "";
  const [name, domain] = email.toLowerCase().split("@");
  return `${name.slice(0, 2)}***@${domain}`.slice(0, 190);
}
