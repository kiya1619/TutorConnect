"use server";

import { z } from "zod";
import { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/access";

export async function updateReportSettings(formData: FormData) {
  await requireRole("ADMIN");

  const parsed = z.object({
    channel: z.enum(["NONE", "TELEGRAM"]),
    frequency: z.enum(["DAILY", "WEEKLY", "MONTHLY"]),
    payAfterCollection: z.boolean(),
  }).safeParse({
    channel: formData.get("channel"),
    frequency: formData.get("frequency"),
    payAfterCollection: formData.get("payAfterCollection") === "on",
  });

  if (!parsed.success) redirect("/admin/reports?error=invalid");

  await db.settings.upsert({
    where: { id: 1 },
    update: {
      defaultReportChannel: parsed.data.channel,
      defaultReportFrequency: parsed.data.frequency,
      payAfterCollection: parsed.data.payAfterCollection,
    },
    create: {
      id: 1,
      defaultReportChannel: parsed.data.channel,
      defaultReportFrequency: parsed.data.frequency,
      payAfterCollection: parsed.data.payAfterCollection,
    },
  });

  revalidatePath("/admin/reports");
  redirect("/admin/reports?success=settings");
}

export async function sendTelegramTutorMessage(userId: string, text: string) {
  const tutor = await db.tutor.findUnique({
    where: { userId },
    select: { telegramChatId: true, reportChannel: true },
  });

  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token || !tutor?.telegramChatId || tutor.reportChannel !== "TELEGRAM") {
    return false;
  }

  const response = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ chat_id: tutor.telegramChatId, text }),
  });

  return response.ok;
}

export async function sendTelegramReports() {
  await requireRole("ADMIN");
  const sent = await dispatchTelegramReports();
  redirect(`/admin/reports?success=${sent ? "sent" : "config"}`);
}

export async function updateTutorTelegram(formData: FormData) {
  await requireRole("ADMIN");

  const parsed = z.object({
    tutorId: z.string().cuid(),
    chatId: z.string().trim().max(100),
  }).safeParse({
    tutorId: formData.get("tutorId"),
    chatId: formData.get("chatId") || "",
  });

  if (!parsed.success) redirect("/admin/reports?error=invalid");

  await db.tutor.update({
    where: { userId: parsed.data.tutorId },
    data: {
      telegramChatId: parsed.data.chatId || null,
      reportChannel: parsed.data.chatId ? "TELEGRAM" : "NONE",
    },
  });

  revalidatePath("/admin/reports");
  redirect("/admin/reports?success=tutor-parent");
}

export async function updateParentTelegram(formData: FormData) {
  await requireRole("ADMIN");

  const parsed = z.object({
    parentId: z.string().cuid(),
    chatId: z.string().trim().max(100),
  }).safeParse({
    parentId: formData.get("parentId"),
    chatId: formData.get("chatId") || "",
  });

  if (!parsed.success) redirect("/admin/reports?error=invalid");

  await db.parent.update({
    where: { userId: parsed.data.parentId },
    data: {
      telegramChatId: parsed.data.chatId || null,
      reportChannel: parsed.data.chatId ? "TELEGRAM" : "NONE",
    },
  });

  revalidatePath("/admin/reports");
  redirect("/admin/reports?success=parent");
}

function getReportPeriod(frequency: "DAILY" | "WEEKLY" | "MONTHLY") {
  const today = new Date();
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: process.env.APP_TIMEZONE || "UTC",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(today);

  const get = (type: string) =>
    parts.find((item) => item.type === type)?.value;

  const year = Number(get("year"));
  const month = Number(get("month"));
  const day = Number(get("day"));

  const start = new Date(Date.UTC(year, month - 1, 1));
  const end = new Date(Date.UTC(year, month - 1, day, 23, 59, 59));

  if (frequency === "DAILY") {
    start.setUTCDate(day);
    start.setUTCMonth(month - 1);
    start.setUTCFullYear(year);
  } else if (frequency === "WEEKLY") {
    const weekday = new Date(Date.UTC(year, month - 1, day)).getUTCDay();
    const mondayOffset = weekday === 0 ? -6 : 1 - weekday;
    start.setUTCFullYear(year, month - 1, day + mondayOffset);
  }

  start.setUTCHours(0, 0, 0, 0);

  return { start, end };
}

function splitTelegramText(text: string, limit = 3500) {
  const chunks: string[] = [];
  let remaining = text;

  while (remaining.length > limit) {
    let splitAt = remaining.lastIndexOf("\n", limit);
    if (splitAt < 0) splitAt = limit;
    chunks.push(remaining.slice(0, splitAt));
    remaining = remaining.slice(splitAt).replace(/^\n/, "");
  }

  if (remaining) chunks.push(remaining);
  return chunks;
}

export async function dispatchTelegramReports() {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) return false;

  const settings = await db.settings.findUnique({ where: { id: 1 } });
  if (!settings || settings.defaultReportChannel !== "TELEGRAM") return false;

  const parents = await db.parent.findMany({
    where: {
      reportChannel: "TELEGRAM",
      telegramChatId: { not: null },
    },
    include: { user: { select: { name: true } } },
  });

  const { start, end } = getReportPeriod(settings.defaultReportFrequency);

  for (const parent of parents) {
    const [sessions, statusCounts, payments] = await Promise.all([
      db.sessionLog.findMany({
        where: {
          status: "APPROVED",
          date: { gte: start, lte: end },
          contract: { parentId: parent.userId },
        },
        select: {
          date: true,
          hours: true,
          lessonTaught: true,
          billedAmount: true,
          contract: {
            select: {
              tutor: { select: { user: { select: { name: true } } } },
              request: {
                select: {
                  subject: true,
                  child: { select: { name: true } },
                },
              },
            },
          },
        },
        orderBy: [{ date: "asc" }, { createdAt: "asc" }],
      }),
      db.sessionLog.groupBy({
        by: ["status"],
        where: {
          date: { gte: start, lte: end },
          contract: { parentId: parent.userId },
        },
        _count: { _all: true },
      }),
      db.parentPayment.findMany({
        where: {
          parentId: parent.userId,
          paidAt: { gte: start, lte: end },
        },
        select: { paidAt: true, amount: true, method: true, reference: true },
        orderBy: { paidAt: "asc" },
      }),
    ]);

    const currency = process.env.DEFAULT_CURRENCY || "ETB";
    const totalHours = sessions.reduce(
      (sum, session) => sum.add(session.hours),
      new Prisma.Decimal(0)
    );
    const totalBilled = sessions.reduce(
      (sum, session) => sum.add(session.billedAmount || 0),
      new Prisma.Decimal(0)
    );
    const totalPaid = payments.reduce(
      (sum, payment) => sum.add(payment.amount),
      new Prisma.Decimal(0)
    );

    const statusMap = new Map(
      statusCounts.map((item) => [item.status, item._count._all])
    );

    const periodLabel = `${start.toISOString().slice(0, 10)} to ${end.toISOString().slice(0, 10)}`;
    const lines = [
      `TutorConnect ${settings.defaultReportFrequency.toLowerCase()} detailed report`,
      `Parent: ${parent.user.name}`,
      `Period: ${periodLabel}`,
      ``,
      `Approved sessions: ${sessions.length}`,
      `Submitted: ${statusMap.get("SUBMITTED") || 0}`,
      `Disputed: ${statusMap.get("DISPUTED") || 0}`,
      `Rejected: ${statusMap.get("REJECTED") || 0}`,
      `Total hours: ${totalHours.toFixed(2)}`,
      `Approved charges: ${currency} ${totalBilled.toFixed(2)}`,
      `Payments recorded: ${currency} ${totalPaid.toFixed(2)}`,
      ``,
      `SESSION DETAILS`,
    ];

    if (sessions.length === 0) {
      lines.push("No approved tutoring sessions were recorded in this period.");
    } else {
      for (const session of sessions) {
        const lesson = session.lessonTaught
          .replace(/\s+/g, " ")
          .trim()
          .slice(0, 240);
        lines.push(
          `${session.date.toISOString().slice(0, 10)} | ${session.contract.request.child.name} | ${session.contract.request.subject}`,
          `Tutor: ${session.contract.tutor.user.name}`,
          `Hours: ${session.hours.toFixed(2)} | Charge: ${currency} ${session.billedAmount?.toFixed(2) || "0.00"}`,
          `Lesson: ${lesson || "No lesson description"}`,
          ""
        );
      }
    }

    lines.push("PAYMENTS", payments.length === 0 ? "No payments recorded in this period." : "");
    for (const payment of payments) {
      lines.push(
        `${payment.paidAt.toISOString().slice(0, 10)} | ${currency} ${payment.amount.toFixed(2)} | ${payment.method}${payment.reference ? ` | ${payment.reference}` : ""}`
      );
    }

    for (const text of splitTelegramText(lines.join("\n"))) {
      await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ chat_id: parent.telegramChatId, text }),
      });
    }
  }

  return parents.length > 0;
}
