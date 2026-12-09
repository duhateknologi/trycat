import { db } from "../db";

export async function premiumUntil(userId: string) {
  const row = await db.entitlement.findFirst({
    where: { userId, revokedAt: null, expiresAt: { gt: new Date() } },
    orderBy: { expiresAt: "desc" },
  });
  return row?.expiresAt ?? null;
}
