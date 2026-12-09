import type { Prisma } from "@/generated/prisma/client";
import { db } from "../db";
import { parseCsv } from "./csv";
import { QUOTA, type SubtestName } from "./quota";
import { questionSchema, type QuestionInput } from "./schema";

export const MAX_FILE_BYTES = 5 * 1024 * 1024;

export function parseFile(name: string, text: string): unknown[] {
  if (name.toLowerCase().endsWith(".csv")) return parseCsv(text);
  if (!name.toLowerCase().endsWith(".json")) throw new Error("hanya .json atau .csv");
  const data: unknown = JSON.parse(text.replace(/^﻿/, ""));
  if (!Array.isArray(data)) throw new Error("JSON harus berupa daftar soal");
  return data;
}

/** Baris gagal tidak membatalkan baris lain; code yang sudah ada dilewati. */
export async function importQuestions(items: unknown[], dryRun = false, overwrite = false) {
  const failed: { row: number; code: string; reason: string }[] = [];
  const valid: QuestionInput[] = [];
  const seen = new Set<string>();
  items.forEach((item, i) => {
    const parsed = questionSchema.safeParse(item);
    const code = String((item as { code?: unknown })?.code ?? "");
    if (!parsed.success) {
      failed.push({ row: i + 1, code, reason: parsed.error.issues.map((x) => x.message).join("; ") });
    } else if (seen.has(parsed.data.code)) {
      failed.push({ row: i + 1, code, reason: "code ganda dalam file" });
    } else {
      seen.add(parsed.data.code);
      valid.push(parsed.data);
    }
  });

  const existing = new Set(
    (await db.question.findMany({ where: { code: { in: [...seen] } }, select: { code: true } })).map((q) => q.code),
  );
  const fresh = valid.filter((q) => !existing.has(q.code));
  let created = fresh.length;
  if (!dryRun && fresh.length) {
    created = (await db.question.createMany({ data: fresh as Prisma.QuestionCreateManyInput[], skipDuplicates: true })).count;
  }
  let updated = 0;
  if (overwrite) {
    const old = valid.filter((q) => existing.has(q.code));
    updated = old.length;
    if (!dryRun) {
      for (const q of old) await db.question.update({ where: { code: q.code }, data: q as Prisma.QuestionUpdateInput });
    }
  }
  return { created, updated, skipped: valid.length - created - updated, failed, dryRun };
}

export async function stock() {
  const counts = await db.question.groupBy({ by: ["subtest", "topic"], where: { status: "active" }, _count: true });
  return (Object.keys(QUOTA) as SubtestName[]).flatMap((subtest) =>
    Object.entries(QUOTA[subtest]).map(([topic, quota]) => ({
      subtest,
      topic,
      quota: quota as number,
      active: counts.find((c) => c.subtest === subtest && c.topic === topic)?._count ?? 0,
    })),
  );
}
