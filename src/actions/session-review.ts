"use server";

import { db } from "@/lib/db";
import { requireRole } from "@/lib/access";
import { calculateSessionMoney } from "@/lib/session-money";

import {
  sessionDate,
  sessionDateSchema,
  formatSessionDate,
  platformToday,
} from "@/lib/session-dates";

import { Prisma } from "@prisma/client";
import { z } from "zod";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createParentNotification } from "@/lib/notifications";

const logIdSchema = z.union([
  z.string().uuid(),
  z.string().cuid(),
]);

const reviewSchema = z.object({
  logId: logIdSchema,

  decision: z.enum([
    "APPROVE",
    "DISPUTE",
    "REJECT",
  ]),

  note: z.string()
    .trim()
    .max(2000),
});

const sessionRangeSchema = z.object({
  fromDate: sessionDateSchema,
  toDate: sessionDateSchema,
  tutorId: z.union([z.literal(""), z.string().cuid()]),
});

function parseSessionRange(form: FormData) {
  const parsed = sessionRangeSchema.safeParse({
    fromDate: form.get("fromDate"),
    toDate: form.get("toDate"),
    tutorId: form.get("tutorId") ?? "",
  });
  return parsed.success && parsed.data.fromDate <= parsed.data.toDate
    ? parsed.data
    : null;
}

export async function previewSessionRange(form: FormData) {
  await requireRole("ADMIN");
  const range = parseSessionRange(form);
  if (!range) return { error: "Choose a valid date range." } as const;

  const logs = await db.sessionLog.findMany({
    where: {
      status: "SUBMITTED",
      payoutId: null,
      date: {
        gte: sessionDate(range.fromDate),
        lte: sessionDate(range.toDate),
      },
      contract: {
        status: "ACTIVE",
        ...(range.tutorId ? { tutorId: range.tutorId } : {}),
      },
    },
    include: {
      contract: {
        include: {
          tutor: { include: { user: { select: { name: true } } } },
            parent: { include: { user: { select: { name: true } } } },
          request: { select: { subject: true, child: { select: { name: true } } } },
        },
      },
    },
    orderBy: [{ date: "asc" }, { createdAt: "asc" }],
  });

  const eligible = logs.filter((log) => {
    const date = formatSessionDate(log.date);
    return date <= platformToday() &&
      date >= formatSessionDate(log.contract.startDate) &&
      (!log.contract.endDate || date <= formatSessionDate(log.contract.endDate));
  });
  const sessions = eligible.map((log) => {
    const money = calculateSessionMoney(
      log.hours,
      log.contract.hourlyRate,
      log.contract.commissionPercent,
    );
    return {
      id: log.id,
      contractId: log.contractId,
      date: formatSessionDate(log.date),
      tutor: log.contract.tutor.user.name,
      parent: log.contract.parent.user.name,
      child: log.contract.request.child.name,
      subject: log.contract.request.subject,
      hours: log.hours.toFixed(2),
      billed: money.billedAmount.toFixed(2),
      tutorAmount: money.tutorAmount.toFixed(2),
      adminAmount: money.adminAmount.toFixed(2),
    };
  });
  const total = (key: "billedAmount" | "tutorAmount" | "adminAmount") =>
    eligible.reduce((sum, log) => {
      const money = calculateSessionMoney(
        log.hours,
        log.contract.hourlyRate,
        log.contract.commissionPercent,
      );
      return sum.add(money[key]);
    }, new Prisma.Decimal(0)).toFixed(2);
  const totalHours = eligible.reduce(
    (sum, log) => sum.add(log.hours),
    new Prisma.Decimal(0),
  ).toFixed(2);

  return {
    fromDate: range.fromDate,
    toDate: range.toDate,
    sessions,
    totalHours,
    totalBilled: total("billedAmount"),
    tutorAmount: total("tutorAmount"),
    adminAmount: total("adminAmount"),
  };
}

export async function approveSessionRange(form: FormData) {
  const admin = await requireRole("ADMIN");
  const range = parseSessionRange(form);
  if (!range || form.get("confirmed") !== "yes") {
    redirect("/admin/sessions?error=range-confirmation");
  }

  const fromDate = sessionDate(range.fromDate);
  const toDate = sessionDate(range.toDate);
  let approved: Array<{ id: string; parentId: string; subject: string }> = [];

  try {
    approved = await db.$transaction(async (tx) => {
      const logs = await tx.sessionLog.findMany({
        where: {
          status: "SUBMITTED",
          payoutId: null,
          date: { gte: fromDate, lte: toDate },
          contract: {
            status: "ACTIVE",
            ...(range.tutorId ? { tutorId: range.tutorId } : {}),
          },
        },
        include: {
          contract: {
            include: {
              request: { select: { subject: true } },
            },
          },
        },
      });

      const today = platformToday();
      const approvedLogs: typeof approved = [];
      for (const log of logs) {
        const date = formatSessionDate(log.date);
        if (
          date > today ||
          date < formatSessionDate(log.contract.startDate) ||
          (log.contract.endDate && date > formatSessionDate(log.contract.endDate))
        ) continue;

        const money = calculateSessionMoney(
          log.hours,
          log.contract.hourlyRate,
          log.contract.commissionPercent,
        );
        const updated = await tx.sessionLog.updateMany({
          where: {
            id: log.id,
            status: "SUBMITTED",
            payoutId: null,
            approvedAt: null,
          },
          data: {
            status: "APPROVED",
            approvedAt: new Date(),
            approvalNote: `Approved by admin for ${range.fromDate} to ${range.toDate}`,
            ...money,
          },
        });
        if (updated.count !== 1) continue;

        approvedLogs.push({
          id: log.id,
          parentId: log.contract.parentId,
          subject: log.contract.request.subject,
        });
        await tx.auditLog.create({
          data: {
            actorId: admin.id,
            action: "SESSION_APPROVED",
            entityType: "SESSION_LOG",
            entityId: log.id,
            details: {
              approvalType: "DATE_RANGE",
              fromDate: range.fromDate,
              toDate: range.toDate,
              hours: log.hours.toFixed(2),
              billed: money.billedAmount.toFixed(2),
              tutor: money.tutorAmount.toFixed(2),
              admin: money.adminAmount.toFixed(2),
            },
          },
        });
      }
      return approvedLogs;
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2034") {
      redirect("/admin/sessions?error=conflict");
    }
    throw error;
  }

  refreshSessions();
  await Promise.allSettled(approved.map((log) => createParentNotification({
    parentId: log.parentId,
    type: "SESSION_APPROVED",
    title: "Session approved",
    message: `A session for ${log.subject} was approved.`,
    href: "/parent/sessions",
  })));

  if (approved.length === 0) redirect("/admin/sessions?error=range-empty");
  const redirectParams = new URLSearchParams({
    status: "APPROVED",
    success: "range-approved",
    count: String(approved.length),
    fromDate: range.fromDate,
    toDate: range.toDate,
  });
  if (range.tutorId) redirectParams.set("tutorId", range.tutorId);
  redirect(`/admin/sessions?${redirectParams.toString()}`);
}

function refreshSessions() {
  revalidatePath("/admin/sessions");
  revalidatePath("/tutor/logs");
  revalidatePath("/tutor/earnings");
  revalidatePath("/parent/sessions");
}

export async function reviewSession(form: FormData) {
  const admin = await requireRole("ADMIN");

  const parsed = reviewSchema.safeParse({
    logId: form.get("logId"),
    decision: form.get("decision"),
    note: form.get("note") || "",
  });

  if (!parsed.success) {
    redirect("/admin/sessions?error=invalid");
  }

  const data = parsed.data;

  if (
    data.decision !== "APPROVE" &&
    data.note.length < 3
  ) {
    redirect("/admin/sessions?error=reason");
  }

  if (
    data.decision === "APPROVE" &&
    form.get("confirmed") !== "yes"
  ) {
    redirect("/admin/sessions?error=confirmation");
  }

  let outcome = "invalid";
  const notificationTarget: {
    value:
      | { parentId: string; subject: string }
      | null;
  } = { value: null };

  try {
    outcome = await db.$transaction(
      async (tx) => {
        const log = await tx.sessionLog.findUnique({
          where: {
            id: data.logId,
          },

          include: {
            contract: {
              select: {
                id: true,
                hourlyRate: true,
                commissionPercent: true,
                startDate: true,
                endDate: true,
                status: true,
                parentId: true,

                request: {
                  select: {
                    subject: true,
                  },
                },
              },
            },
          },
        });

        if (!log || log.payoutId) {
          return "unavailable";
        }

        const requiredStatus =
          data.decision === "REJECT"
            ? "DISPUTED"
            : "SUBMITTED";

        if (log.status !== requiredStatus) {
          return "reviewed";
        }

        if (data.decision === "APPROVE") {
          const date = formatSessionDate(log.date);

          if (
            log.contract.status !== "ACTIVE" ||
            date > platformToday() ||
            date < formatSessionDate(
              log.contract.startDate
            ) ||
            (
              log.contract.endDate &&
              date > formatSessionDate(
                log.contract.endDate
              )
            )
          ) {
            return "date";
          }

          const money = calculateSessionMoney(
            log.hours,
            log.contract.hourlyRate,
            log.contract.commissionPercent
          );

          // Claim and approve this session only if it is
          // still submitted and has not entered a payout.
          const updated = await tx.sessionLog.updateMany({
            where: {
              id: log.id,
              status: "SUBMITTED",
              payoutId: null,
              approvedAt: null,
            },

            data: {
              status: "APPROVED",
              approvalNote: data.note || null,
              approvedAt: new Date(),

              // Financial snapshots must never be
              // recalculated from a changed contract.
              ...money,
            },
          });

          if (updated.count !== 1) {
            return "reviewed";
          }

          notificationTarget.value = {
            parentId: log.contract.parentId,
            subject: log.contract.request.subject,
          };

          await tx.auditLog.create({
            data: {
              actorId: admin.id,
              action: "SESSION_APPROVED",
              entityType: "SESSION_LOG",
              entityId: log.id,

              details: {
                parentConfirmedByPhone: true,
                hours: log.hours.toFixed(2),

                rate:
                  money.rateSnapshot.toFixed(2),

                commission:
                  money.commissionSnapshot.toFixed(2),

                billed:
                  money.billedAmount.toFixed(2),

                tutor:
                  money.tutorAmount.toFixed(2),

                admin:
                  money.adminAmount.toFixed(2),

                note: data.note || null,
              },
            },
          });

          return "approved";
        }

        const nextStatus =
          data.decision === "DISPUTE"
            ? "DISPUTED"
            : "REJECTED";

        const updated = await tx.sessionLog.updateMany({
          where: {
            id: log.id,
            status: requiredStatus,
            payoutId: null,
            approvedAt: null,
          },

          data: {
            status: nextStatus,
            approvalNote: data.note,
          },
        });

        if (updated.count !== 1) {
          return "reviewed";
        }

        if (nextStatus === "REJECTED") {
          notificationTarget.value = {
            parentId: log.contract.parentId,
            subject: log.contract.request.subject,
          };
        }

        await tx.auditLog.create({
          data: {
            actorId: admin.id,
            action: `SESSION_${nextStatus}`,
            entityType: "SESSION_LOG",
            entityId: log.id,

            details: {
              previousStatus: requiredStatus,
              note: data.note,
            },
          },
        });

        return nextStatus.toLowerCase();
      },

      {
        isolationLevel:
          Prisma.TransactionIsolationLevel.Serializable,
      }
    );

  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2034"
    ) {
      redirect("/admin/sessions?error=conflict");
    }

    throw error;
  }

  refreshSessions();

  if (
    notificationTarget.value &&
    (outcome === "approved" || outcome === "rejected")
  ) {
    await createParentNotification({
      parentId: notificationTarget.value.parentId,
      type:
        outcome === "approved"
          ? "SESSION_APPROVED"
          : "SESSION_REJECTED",
      title:
        outcome === "approved"
          ? "Session approved"
          : "Session rejected",
      message:
        outcome === "approved"
          ? `A session for ${notificationTarget.value.subject} was approved.`
          : `A session for ${notificationTarget.value.subject} was rejected.`,
      href: "/parent/sessions",
    });
  }

  if (
    !["approved", "disputed", "rejected"]
      .includes(outcome)
  ) {
    redirect(
      `/admin/sessions?error=${encodeURIComponent(outcome)}`
    );
  }

  redirect(`/admin/sessions?success=${outcome}`);
}


const correctionSchema = z.object({
  logId: logIdSchema,

  date: sessionDateSchema,

  hours: z.string()
    .trim()
    .regex(/^(?:0|[1-9]\d?)(?:\.\d{1,2})?$/)
    .refine((value) => {
      if (!/^\d+(?:\.\d{1,2})?$/.test(value)) {
        return false;
      }

      const hours = new Prisma.Decimal(value);

      return hours.gt(0) && hours.lte(24);
    }),

  lessonTaught: z.string()
    .trim()
    .min(1)
    .max(5000),

  note: z.string()
    .trim()
    .min(3)
    .max(2000),
});


export async function correctSession(form: FormData) {
  const admin = await requireRole("ADMIN");

  const parsed = correctionSchema.safeParse({
    logId: form.get("logId"),
    date: form.get("date"),
    hours: form.get("hours"),
    lessonTaught: form.get("lessonTaught"),
    note: form.get("note"),
  });

  if (!parsed.success) {
    redirect(
      "/admin/sessions?status=DISPUTED&error=invalid"
    );
  }

  const data = parsed.data;

  let outcome = "invalid";

  try {
    outcome = await db.$transaction(
      async (tx) => {
        const log = await tx.sessionLog.findFirst({
          where: {
            id: data.logId,
            status: "DISPUTED",
            payoutId: null,
            approvedAt: null,
          },

          include: {
            contract: {
              select: {
                tutorId: true,
                startDate: true,
                endDate: true,
                status: true,
              },
            },
          },
        });

        if (
          !log ||
          log.contract.status !== "ACTIVE"
        ) {
          return "unavailable";
        }

        if (
          data.date < formatSessionDate(
            log.contract.startDate
          ) ||
          (
            log.contract.endDate &&
            data.date > formatSessionDate(
              log.contract.endDate
            )
          )
        ) {
          return "date";
        }

        const date = sessionDate(data.date);

        const hours = new Prisma.Decimal(
          data.hours
        );

        const otherLogs = await tx.sessionLog.aggregate({
          where: {
            id: {
              not: log.id,
            },

            date,

            status: {
              not: "REJECTED",
            },

            contract: {
              tutorId: log.contract.tutorId,
            },
          },

          _sum: {
            hours: true,
          },
        });

        const total = (
          otherLogs._sum.hours ||
          new Prisma.Decimal(0)
        ).plus(hours);

        if (total.gt(24)) {
          return "hours";
        }

        const result = await tx.sessionLog.updateMany({
          where: {
            id: log.id,
            status: "DISPUTED",
            payoutId: null,
            approvedAt: null,
          },

          data: {
            date,
            hours,
            lessonTaught: data.lessonTaught,
            approvalNote: data.note,
            status: "SUBMITTED",
          },
        });

        if (result.count !== 1) {
          return "reviewed";
        }

        await tx.auditLog.create({
          data: {
            actorId: admin.id,
            action: "SESSION_CORRECTED",
            entityType: "SESSION_LOG",
            entityId: log.id,

            details: {
              previousDate:
                formatSessionDate(log.date),

              correctedDate: data.date,

              previousHours:
                log.hours.toFixed(2),

              correctedHours:
                hours.toFixed(2),

              lessonChanged:
                log.lessonTaught !== data.lessonTaught,

              reason: data.note,
            },
          },
        });

        return "corrected";
      },

      {
        isolationLevel:
          Prisma.TransactionIsolationLevel.Serializable,
      }
    );

  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2034"
    ) {
      redirect("/admin/sessions?error=conflict");
    }

    throw error;
  }

  refreshSessions();

  if (outcome !== "corrected") {
    redirect(
      `/admin/sessions?status=DISPUTED&error=${encodeURIComponent(outcome)}`
    );
  }

  redirect("/admin/sessions?success=corrected");
}
