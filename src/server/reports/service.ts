import { Prisma } from "@/generated/prisma/client";
import { PAGE_SIZE, AdminError, type Admin, type ListQuery } from "../admin/service";
import { audit } from "../audit";
import { db } from "../db";

const AUTO_DISABLE = 3;

export async function createReport(
  user: { id: string }, questionId: string,
  input: { reason: "kunci_salah" | "soal_tidak_jelas" | "salah_ketik" | "lainnya"; note?: string }, headers: Headers,
) {
  const uuid = /^[0-9a-f-]{36}$/i.test(questionId);
  const received = uuid && (
    (await db.examAnswer.count({ where: { questionId, session: { userId: user.id } } })) ||
    (await db.drillAnswer.count({ where: { questionId, session: { userId: user.id } } }))
  );
  if (!received) throw new AdminError(404, "not_found");
  try {
    await db.questionReport.create({ data: { userId: user.id, questionId, reason: input.reason, note: input.note || null } });
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") throw new AdminError(409, "already_reported");
    throw e;
  }
  await audit({ action: "content.question_reported", actor: user, headers, targetType: "question", targetId: questionId, metadata: { reason: input.reason } });
  // Satu laporan per akun, jadi jumlah laporan terbuka = jumlah akun berbeda.
  if ((await db.questionReport.count({ where: { questionId, status: "open" } })) >= AUTO_DISABLE) {
    const { count } = await db.question.updateMany({ where: { id: questionId, status: "active" }, data: { status: "inactive" } });
    if (count) await audit({ action: "content.question_auto_disabled", targetType: "question", targetId: questionId });
  }
}

export async function listReports({ filter, page }: ListQuery) {
  const where = { status: (["open", "resolved", "rejected"].includes(filter) ? filter : "open") as "open" };
  const [items, total] = await Promise.all([
    db.questionReport.findMany({
      where, orderBy: { createdAt: "asc" }, skip: (page - 1) * PAGE_SIZE, take: PAGE_SIZE,
      select: { id: true, reason: true, note: true, status: true, createdAt: true, questionId: true, question: { select: { code: true, status: true } }, user: { select: { email: true } } },
    }),
    db.questionReport.count({ where }),
  ]);
  return { items, total };
}

export async function decideReport(admin: Admin, id: string, status: "resolved" | "rejected", reason: string, headers: Headers) {
  const { count } = /^[0-9a-f-]{36}$/i.test(id) ? await db.questionReport.updateMany({ where: { id, status: "open" }, data: { status } }) : { count: 0 };
  if (!count) throw new AdminError(404, "not_found");
  await audit({ action: `admin.report_${status}`, actor: admin, headers, targetType: "report", targetId: id, metadata: { reason } });
}
