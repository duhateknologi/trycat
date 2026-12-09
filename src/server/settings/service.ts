import { Prisma } from "@/generated/prisma/client";
import { audit } from "../audit";
import { db } from "../db";

export const SETTING_KEYS = ["price", "premium_end", "free_tryouts"] as const;
export type SettingKey = (typeof SETTING_KEYS)[number];

/** Nilai bila belum ada perubahan di database. */
export const DEFAULTS: Record<SettingKey, string> = {
  price: "17000",
  premium_end: "2027-08-17T23:59:59+07:00",
  free_tryouts: "1",
};

export const LIMITS = {
  price: { min: 1_000, max: 500_000 },
  freeTryouts: { min: 0, max: 10 },
  premiumEndMax: new Date("2028-12-31T23:59:59+07:00"),
  scheduleDays: 365,
} as const;

export class SettingError extends Error {
  constructor(public status: number, public code: string) {
    super(code);
  }
}

type Row = { key: string; value: string; effectiveFrom: Date; createdAt: Date };

/** Perubahan yang sedang berlaku untuk key: effectiveFrom terbaru yang sudah lewat. */
export function pickEffective<T extends Row>(rows: T[], key: SettingKey, now = new Date()): T | undefined {
  return rows
    .filter((r) => r.key === key && r.effectiveFrom.getTime() <= now.getTime())
    .sort((a, b) => b.effectiveFrom.getTime() - a.effectiveFrom.getTime() || b.createdAt.getTime() - a.createdAt.getTime())[0];
}

export const resolveValue = (rows: Row[], key: SettingKey, now = new Date()) => pickEffective(rows, key, now)?.value ?? DEFAULTS[key];

const TTL_MS = 60_000;
let cache: { at: number; rows: Row[] } | null = null;
export const clearSettingsCache = () => { cache = null; };

/** Seluruh perubahan aktif disimpan di memori 60 detik; waktu berlaku tetap dihitung per panggilan. */
async function rows(fresh: boolean) {
  if (!fresh && cache && Date.now() - cache.at < TTL_MS) return cache.rows;
  const loaded = await db.settingChange.findMany({
    where: { cancelledAt: null },
    select: { key: true, value: true, effectiveFrom: true, createdAt: true },
  });
  cache = { at: Date.now(), rows: loaded };
  return loaded;
}

/** `fresh` melewati cache: dipakai saat membuat pesanan dan memberi Premium. */
export async function getPrice(fresh = false) {
  return Number(resolveValue(await rows(fresh), "price"));
}
export async function getPremiumEnd(fresh = false) {
  return new Date(resolveValue(await rows(fresh), "premium_end"));
}
export async function getFreeTryouts(fresh = false) {
  return Number(resolveValue(await rows(fresh), "free_tryouts"));
}
export async function getPublicSettings() {
  const all = await rows(false);
  return {
    price: Number(resolveValue(all, "price")),
    premiumEnd: new Date(resolveValue(all, "premium_end")).toISOString(),
    freeTryouts: Number(resolveValue(all, "free_tryouts")),
  };
}

function integer(raw: string, min: number, max: number) {
  if (!/^\d{1,9}$/.test(raw)) throw new SettingError(422, "invalid_value");
  const n = Number(raw);
  if (n < min || n > max) throw new SettingError(422, "out_of_range");
  return String(n);
}

/** Memeriksa nilai dari admin dan mengembalikan bentuk yang disimpan. */
export function normalizeValue(key: SettingKey, raw: string, effectiveFrom: Date) {
  if (key === "price") return integer(raw, LIMITS.price.min, LIMITS.price.max);
  if (key === "free_tryouts") return integer(raw, LIMITS.freeTryouts.min, LIMITS.freeTryouts.max);
  // Tanggal akhir: YYYY-MM-DD, berlaku sampai 23:59:59 WIB hari itu.
  if (!/^\d{4}-\d{2}-\d{2}$/.test(raw)) throw new SettingError(422, "invalid_value");
  const end = new Date(`${raw}T23:59:59+07:00`);
  // Tanggal yang tidak ada (30 Februari) bergeser ke bulan berikutnya; tolak.
  if (Number.isNaN(end.getTime()) || new Date(`${raw}T00:00:00Z`).toISOString().slice(0, 10) !== raw) throw new SettingError(422, "invalid_value");
  if (end.getTime() <= Math.max(Date.now(), effectiveFrom.getTime())) throw new SettingError(422, "end_in_past");
  if (end.getTime() > LIMITS.premiumEndMax.getTime()) throw new SettingError(422, "out_of_range");
  return `${raw}T23:59:59+07:00`;
}

export type Admin = { id: string; role?: string };

export async function scheduleChange(
  admin: Admin,
  input: { key: SettingKey; value: string; effectiveFrom?: Date; reason: string },
  headers?: Headers,
) {
  const now = Date.now();
  const effectiveFrom = input.effectiveFrom ?? new Date(now);
  if (input.effectiveFrom && effectiveFrom.getTime() < now - 60_000) throw new SettingError(422, "effective_in_past");
  if (effectiveFrom.getTime() > now + LIMITS.scheduleDays * 86_400_000) throw new SettingError(422, "effective_too_far");
  const value = normalizeValue(input.key, input.value, effectiveFrom);
  const before = resolveValue(await rows(true), input.key);
  let created;
  try {
    created = await db.settingChange.create({
      data: { key: input.key, value, reason: input.reason, effectiveFrom, createdById: admin.id },
    });
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") throw new SettingError(409, "conflict");
    throw e;
  }
  clearSettingsCache();
  await audit({
    action: "settings.change_scheduled",
    actor: admin,
    targetType: "setting",
    targetId: input.key,
    headers,
    metadata: { changeId: created.id, from: before, to: value, effectiveFrom: effectiveFrom.toISOString(), reason: input.reason },
  });
  return { id: created.id, key: input.key, value, effectiveFrom: effectiveFrom.toISOString() };
}

export async function cancelChange(admin: Admin, id: string, reason: string, headers?: Headers) {
  const change = await db.settingChange.findUnique({ where: { id } });
  if (!change) throw new SettingError(404, "not_found");
  if (change.cancelledAt) throw new SettingError(409, "already_cancelled");
  if (change.effectiveFrom.getTime() <= Date.now()) throw new SettingError(409, "already_effective");
  const { count } = await db.settingChange.updateMany({ where: { id, cancelledAt: null, effectiveFrom: { gt: new Date() } }, data: { cancelledAt: new Date() } });
  if (!count) throw new SettingError(409, "already_effective");
  clearSettingsCache();
  await audit({
    action: "settings.change_cancelled",
    actor: admin,
    targetType: "setting",
    targetId: change.key,
    headers,
    metadata: { changeId: id, value: change.value, effectiveFrom: change.effectiveFrom.toISOString(), reason },
  });
}

/** Untuk halaman admin: nilai berlaku, jadwal, dan riwayat 50 terakhir. */
export async function overview() {
  const all = await db.settingChange.findMany({ orderBy: [{ effectiveFrom: "desc" }, { createdAt: "desc" }], take: 500 });
  const live = all.filter((r) => !r.cancelledAt);
  const now = new Date();
  const iso = (d: Date) => d.toISOString();
  return {
    now: iso(now),
    settings: SETTING_KEYS.map((key) => {
      const current = pickEffective(live, key, now);
      return {
        key,
        value: current?.value ?? DEFAULTS[key],
        since: current ? iso(current.effectiveFrom) : null,
        scheduled: live
          .filter((r) => r.key === key && r.effectiveFrom.getTime() > now.getTime())
          .sort((a, b) => a.effectiveFrom.getTime() - b.effectiveFrom.getTime())
          .map((r) => ({ id: r.id, value: r.value, effectiveFrom: iso(r.effectiveFrom), reason: r.reason })),
      };
    }),
    history: all.slice(0, 50).map((r) => ({
      id: r.id, key: r.key, value: r.value, effectiveFrom: iso(r.effectiveFrom), createdAt: iso(r.createdAt), reason: r.reason, cancelled: !!r.cancelledAt,
    })),
  };
}
