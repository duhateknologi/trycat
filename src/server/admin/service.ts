import type { Prisma } from "@/generated/prisma/client";
import { audit } from "../audit";
import { auth } from "../auth/auth";
import { db } from "../db";
import { premiumUntil } from "../exam/premium";
import { getStatus } from "../payment/midtrans";
import { getPremiumEnd } from "../settings/service";
import { syncReferrerOf } from "../referral/service";
import { applyStatus } from "../payment/service";

export class AdminError extends Error {
  constructor(public status: number, public code: string) {
    super(code);
  }
}

export type Admin = { id: string; role?: string };
export type ListQuery = { search: string; filter: string; page: number };
export const PAGE_SIZE = 10;

const activeEntitlement = () => ({ revokedAt: null, expiresAt: { gt: new Date() } });
const record = (admin: Admin, action: string, targetType: string, targetId: string, headers: Headers, reason?: string) =>
  audit({ action, actor: admin, targetType, targetId, headers, metadata: reason ? { reason } : undefined });

export async function listUsers({ search, filter, page }: ListQuery) {
  const where: Prisma.UserWhereInput = {
    ...(search ? { OR: [{ name: { contains: search, mode: "insensitive" } }, { email: { contains: search, mode: "insensitive" } }] } : {}),
    ...(filter === "premium" ? { entitlements: { some: activeEntitlement() } } : {}),
    ...(filter === "free" ? { entitlements: { none: activeEntitlement() } } : {}),
    ...(filter === "unverified" ? { emailVerified: false } : {}),
    ...(filter === "blocked" ? { blockedAt: { not: null } } : {}),
  };
  const [rows, total] = await Promise.all([
    db.user.findMany({
      where, orderBy: { createdAt: "desc" }, skip: (page - 1) * PAGE_SIZE, take: PAGE_SIZE,
      select: { id: true, name: true, email: true, role: true, emailVerified: true, blockedAt: true, createdAt: true, entitlements: { where: activeEntitlement(), select: { id: true } } },
    }),
    db.user.count({ where }),
  ]);
  return { items: rows.map(({ entitlements, ...u }) => ({ ...u, premium: entitlements.length > 0 })), total };
}

async function findUser(id: string) {
  const user = await db.user.findUnique({ where: { id } });
  if (!user) throw new AdminError(404, "not_found");
  return user;
}

export async function getUser(id: string) {
  const u = await findUser(id);
  const [until, orders, exams, drills, logs] = await Promise.all([
    premiumUntil(id),
    db.order.findMany({ where: { userId: id }, orderBy: { createdAt: "desc" }, take: 10, select: { id: true, orderId: true, status: true, amount: true, createdAt: true } }),
    db.examSession.count({ where: { userId: id } }),
    db.drillSession.count({ where: { userId: id } }),
    db.auditLog.findMany({ where: { OR: [{ actorId: id }, { targetId: id }] }, orderBy: { occurredAt: "desc" }, take: 20, select: { id: true, occurredAt: true, action: true, outcome: true } }),
  ]);
  return {
    id: u.id, name: u.name, email: u.email, role: u.role, emailVerified: u.emailVerified, twoFactorEnabled: u.twoFactorEnabled,
    createdAt: u.createdAt, blockedAt: u.blockedAt, blockReason: u.blockReason, premiumUntil: until, exams, drills, orders, logs,
  };
}

export const USER_ACTIONS = ["premium", "block", "unblock", "resend-verification", "password-reset"] as const;
export type UserAction = (typeof USER_ACTIONS)[number];

export async function userAction(admin: Admin, id: string, action: UserAction, reason: string, headers: Headers) {
  const user = await findUser(id);
  if (action === "premium") {
    if (await premiumUntil(id)) throw new AdminError(409, "already_premium");
    await db.entitlement.create({ data: { userId: id, source: `manual:${Date.now()}`, expiresAt: await getPremiumEnd(true) } });
  } else if (action === "block") {
    if (id === admin.id) throw new AdminError(409, "cannot_block_self");
    await db.$transaction([
      db.user.update({ where: { id }, data: { blockedAt: new Date(), blockReason: reason } }),
      db.session.deleteMany({ where: { userId: id } }),
    ]);
  } else if (action === "unblock") {
    await db.user.update({ where: { id }, data: { blockedAt: null, blockReason: null } });
  } else if (action === "resend-verification") {
    if (user.emailVerified) throw new AdminError(409, "already_verified");
    await auth.api.sendVerificationEmail({ body: { email: user.email, callbackURL: "/dashboard" } });
  } else {
    await auth.api.requestPasswordReset({ body: { email: user.email, redirectTo: "/reset-password" } });
  }
  if (action === "block" || action === "unblock") await syncReferrerOf(id);
  await record(admin, `admin.user_${action.replace("-", "_")}`, "user", id, headers, reason);
}

export async function listOrders({ search, filter, page }: ListQuery) {
  const where: Prisma.OrderWhereInput = {
    ...(search ? { OR: [{ orderId: { contains: search, mode: "insensitive" } }, { user: { email: { contains: search, mode: "insensitive" } } }] } : {}),
    ...(["pending", "paid", "expired", "failed", "refunded"].includes(filter) ? { status: filter as "paid" } : {}),
  };
  const [items, total] = await Promise.all([
    db.order.findMany({
      where, orderBy: { createdAt: "desc" }, skip: (page - 1) * PAGE_SIZE, take: PAGE_SIZE,
      select: { id: true, orderId: true, status: true, amount: true, createdAt: true, paidAt: true, refundNote: true, user: { select: { name: true, email: true } } },
    }),
    db.order.count({ where }),
  ]);
  return { items, total };
}

async function findOrder(id: string) {
  const order = /^[0-9a-f-]{36}$/i.test(id) ? await db.order.findUnique({ where: { id } }) : null;
  if (!order) throw new AdminError(404, "not_found");
  return order;
}

/** Aktivasi tetap hanya berdasarkan jawaban Midtrans, tidak pernah ditetapkan admin. */
export async function recheckOrder(admin: Admin, id: string, reason: string, headers: Headers) {
  const order = await findOrder(id);
  const status = await getStatus(order.orderId).catch(() => null);
  if (!status) throw new AdminError(502, "gateway_error");
  await applyStatus(order, status);
  await record(admin, "admin.order_recheck", "order", order.orderId, headers, reason);
  return { status: (await findOrder(id)).status };
}

export async function markRefunded(admin: Admin, id: string, reason: string, headers: Headers) {
  const order = await findOrder(id);
  await db.$transaction(async (tx) => {
    const { count } = await tx.order.updateMany({ where: { id, status: "paid" }, data: { status: "refunded", refundedAt: new Date(), refundNote: reason } });
    if (!count) throw new AdminError(409, "not_paid");
    await tx.entitlement.updateMany({ where: { userId: order.userId, source: order.orderId }, data: { revokedAt: new Date() } });
  });
  await syncReferrerOf(order.userId);
  await record(admin, "admin.order_refunded", "order", order.orderId, headers, reason);
}
