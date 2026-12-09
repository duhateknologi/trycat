import { randomInt } from "node:crypto";
import { Prisma } from "@/generated/prisma/client";
import { audit } from "../audit";
import { db } from "../db";
import { getFreeTryouts, getPremiumEnd } from "../settings/service";
import { ALPHABET, normalizeCode } from "./code";

export const SIGNUP_CAP = 3;
export const BONUS_PER_BUYER = 2;
export const BUYERS_FOR_PREMIUM = 3;
const SOURCE = "referral";

export const randomCode = (length: number) => Array.from({ length }, () => ALPHABET[randomInt(ALPHABET.length)]).join("");

const taken = (e: unknown) => e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002";

export async function ensureCode(userId: string): Promise<string> {
  for (let attempt = 0; attempt < 5; attempt++) {
    const user = await db.user.findUniqueOrThrow({ where: { id: userId }, select: { referralCode: true } });
    if (user.referralCode) return user.referralCode;
    const code = randomCode(8);
    try {
      await db.user.updateMany({ where: { id: userId, referralCode: null }, data: { referralCode: code } });
    } catch (e) {
      if (!taken(e)) throw e;
    }
  }
  throw new Error("Gagal membuat kode ajakan");
}

/** Pemilik kode yang masih boleh mengajak. */
export async function findReferrer(value: unknown) {
  const code = normalizeCode(value);
  return code ? db.user.findFirst({ where: { referralCode: code, blockedAt: null }, select: { id: true } }) : null;
}

/** Dipanggil hanya saat akun baru dibuat. Kode salah diabaikan tanpa menggagalkan pendaftaran. */
export async function linkReferral(inviteeId: string, value: unknown, headers?: Headers) {
  const referrer = await findReferrer(value);
  if (!referrer || referrer.id === inviteeId) return;
  try {
    await db.referral.create({ data: { referrerId: referrer.id, inviteeId } });
  } catch (e) {
    if (taken(e)) return;
    throw e;
  }
  await audit({ action: "referral.linked", actor: { id: inviteeId }, targetType: "user", targetId: referrer.id, headers });
}

export async function progress(userId: string, client: Prisma.TransactionClient = db) {
  const friend = { emailVerified: true, blockedAt: null };
  const verified = await client.referral.count({ where: { referrerId: userId, invitee: friend } });
  const buyers = await client.referral.count({ where: { referrerId: userId, invitee: { ...friend, orders: { some: { status: "paid" } } } } });
  return { verified, buyers, bonus: Math.min(verified, SIGNUP_CAP) + BONUS_PER_BUYER * buyers };
}

/** Jatah try out tanpa Premium: jatah gratis dari pengaturan admin ditambah hadiah ajakan. */
export async function tryoutQuota(userId: string) {
  const [{ bonus }, used, free] = await Promise.all([progress(userId), db.examSession.count({ where: { userId } }), getFreeTryouts()]);
  return { bonus, remaining: Math.max(0, free + bonus - used) };
}

/** Premium untuk diri sendiri: diberikan atau dicabut. Mengembalikan true bila hadiah pertama terpakai untuk akun ini. */
async function syncSelfReward(tx: Prisma.TransactionClient, userId: string, earned: number, events: string[]) {
  const where = { userId, source: SOURCE };
  const active = await tx.entitlement.count({ where: { ...where, revokedAt: null } });
  // Akun yang sudah Premium dari pembelian, admin, atau kode hadiah menerima seluruh hadiahnya sebagai kode.
  const other = active ? 0 : await tx.entitlement.count({ where: { userId, source: { not: SOURCE }, revokedAt: null, expiresAt: { gt: new Date() } } });
  if (earned > 0 && !other) {
    if (!active) {
      const created = await tx.entitlement.createMany({ data: { ...where, expiresAt: await getPremiumEnd(true) }, skipDuplicates: true });
      if (!created.count) await tx.entitlement.updateMany({ where, data: { revokedAt: null } });
      events.push("referral.premium_granted");
    }
    return true;
  }
  if (!earned && active) {
    await tx.entitlement.updateMany({ where: { ...where, revokedAt: null }, data: { revokedAt: new Date() } });
    events.push("referral.premium_revoked");
  }
  return false;
}

/** Menyamakan jumlah kode hadiah dengan hak saat ini. Kode yang sudah diklaim tidak pernah ditarik. */
async function syncGifts(tx: Prisma.TransactionClient, giverId: string, target: number, events: string[]) {
  const gifts = await tx.premiumGift.findMany({ where: { giverId }, orderBy: { createdAt: "asc" } });
  const live = gifts.filter((g) => !g.cancelledAt);
  if (live.length < target) {
    let missing = target - live.length;
    for (const g of gifts.filter((g) => g.cancelledAt).slice(0, missing)) {
      await tx.premiumGift.update({ where: { id: g.id }, data: { cancelledAt: null } });
      events.push("gift.created");
      missing--;
    }
    for (; missing > 0; missing--) {
      await tx.premiumGift.create({ data: { giverId, code: randomCode(12) } });
      events.push("gift.created");
    }
  } else if (live.length > target) {
    const unclaimed = live.filter((g) => !g.claimedAt).reverse().slice(0, live.length - target);
    for (const g of unclaimed) {
      // Bersyarat: bisa saja baru diklaim sedetik yang lalu.
      const { count } = await tx.premiumGift.updateMany({ where: { id: g.id, claimedAt: null }, data: { cancelledAt: new Date() } });
      if (count) events.push("gift.cancelled");
    }
  }
}

/** Menyesuaikan hadiah dengan jumlah pembeli saat ini. Aman dipanggil berulang. */
export async function syncReward(userId: string) {
  const events: string[] = [];
  const buyers = await db.$transaction(async (tx) => {
    // Satu penyesuaian per akun pada satu waktu, agar kode tidak terbit ganda.
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${userId}))`;
    const { buyers } = await progress(userId, tx);
    const earned = Math.floor(buyers / BUYERS_FOR_PREMIUM);
    const self = await syncSelfReward(tx, userId, earned, events);
    await syncGifts(tx, userId, Math.max(0, earned - (self ? 1 : 0)), events);
    return buyers;
  });
  for (const action of events) await audit({ action, actor: { id: userId }, targetType: "user", targetId: userId, metadata: { buyers } });
}

/** Setelah status teman berubah (bayar, refund, blokir). Kegagalan tidak boleh menggagalkan aksi utama. */
export async function syncReferrerOf(inviteeId: string) {
  try {
    const row = await db.referral.findUnique({ where: { inviteeId }, select: { referrerId: true } });
    if (row) await syncReward(row.referrerId);
  } catch (e) {
    console.error("Gagal memperbarui hadiah ajakan", (e as Error).message);
  }
}

export async function referralStatus(userId: string) {
  // Dihitung ulang saat dibuka, sebagai cadangan bila pembaruan setelah pembayaran pernah gagal.
  await syncReward(userId);
  const [code, p, quota, reward, rows] = await Promise.all([
    ensureCode(userId),
    progress(userId),
    tryoutQuota(userId),
    db.entitlement.count({ where: { userId, source: SOURCE, revokedAt: null } }),
    db.premiumGift.findMany({ where: { giverId: userId }, orderBy: { createdAt: "asc" }, select: { code: true, claimedAt: true, cancelledAt: true } }),
  ]);
  const gifts = rows.map((g) => ({ code: g.code, status: g.claimedAt ? "diklaim" : g.cancelledAt ? "dibatalkan" : "tersedia" } as const));
  return { code, ...p, remainingTryouts: quota.remaining, premiumGranted: reward > 0, gifts };
}
