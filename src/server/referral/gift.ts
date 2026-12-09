import { Prisma } from "@/generated/prisma/client";
import { audit } from "../audit";
import { db } from "../db";
import { premiumUntil } from "../exam/premium";
import { ExamError, type Actor } from "../exam/service";
import { getPremiumEnd } from "../settings/service";
import { normalizeGiftCode } from "./code";

const LIMIT = 5;
const attempts = new Map<string, number[]>();

function throttle(userId: string) {
  const now = Date.now();
  const recent = (attempts.get(userId) ?? []).filter((t) => now - t < 60_000);
  attempts.set(userId, [...recent, now].slice(-LIMIT - 1));
  if (recent.length >= LIMIT) throw new ExamError(429, "too_many_attempts");
}

const find = (value: unknown) => {
  const code = normalizeGiftCode(value);
  return code ? db.premiumGift.findUnique({ where: { code }, include: { giver: { select: { blockedAt: true } } } }) : null;
};

/** Kode yang masih bisa diklaim, untuk kartu hadiah di aplikasi. */
export async function claimableGift(userId: string, value: unknown) {
  const gift = await find(value);
  const usable = gift && !gift.claimedAt && !gift.cancelledAt && !gift.giver.blockedAt && gift.giverId !== userId;
  return usable && Date.now() < (await getPremiumEnd()).getTime() ? gift.code : null;
}

export async function claimGift(user: Actor, value: unknown, headers?: Headers) {
  throttle(user.id);
  const [gift, end] = await Promise.all([find(value), getPremiumEnd(true)]);
  const refuse = async (status: number, reason: string) => {
    await audit({ action: "gift.claim_failed", outcome: "failure", actor: user, headers, targetType: "gift", targetId: gift?.id, metadata: { reason } });
    return new ExamError(status, reason);
  };
  if (!gift || gift.cancelledAt || gift.giver.blockedAt || Date.now() >= end.getTime()) throw await refuse(404, "invalid_code");
  if (gift.claimedAt) throw await refuse(409, "code_used");
  if (gift.giverId === user.id) throw await refuse(409, "own_code");
  if (await premiumUntil(user.id)) throw await refuse(409, "already_premium");
  try {
    await db.$transaction(async (tx) => {
      // Bersyarat: bila dua orang menekan Klaim bersamaan, hanya satu yang berhasil.
      const { count } = await tx.premiumGift.updateMany({ where: { id: gift.id, claimedAt: null, cancelledAt: null }, data: { claimedById: user.id, claimedAt: new Date() } });
      if (!count) throw new ExamError(409, "code_used");
      await tx.entitlement.create({ data: { userId: user.id, source: `gift:${gift.id}`, expiresAt: end } });
    });
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") throw await refuse(409, "already_claimed");
    if (e instanceof ExamError) throw await refuse(e.status, e.code);
    throw e;
  }
  await audit({ action: "gift.claimed", actor: user, headers, targetType: "gift", targetId: gift.id });
  return { premiumUntil: end };
}
