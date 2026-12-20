"use server";

import { db } from "@/lib/db";
import { requireRole } from "@/lib/access";
import { Prisma } from "@prisma/client";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";

import {
  sessionDate,
  sessionDateSchema,
  formatSessionDate,
} from "@/lib/session-dates";

const sessionSchema = z.object({
  contractId: z.string().cuid(),

  submissionId: z.string().uuid(),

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

  extraNotes: z.string()
    .trim()
    .max(3000),
});

export async function submitSession(form: FormData) {
  const tutor = await requireRole("TUTOR");

  const parsed = sessionSchema.safeParse({
    contractId: form.get("contractId"),
    submissionId: form.get("submissionId"),
    date: form.get("date"),
    hours: form.get("hours"),
    lessonTaught: form.get("lessonTaught"),
    extraNotes: form.get("extraNotes") || "",
  });

  if (!parsed.success) {
    redirect("/tutor/log?error=invalid");
  }

  const data = parsed.data;

  let outcome = "invalid";

  try {
    outcome = await db.$transaction(
      async (tx) => {
        const contract = await tx.contract.findFirst({
          where: {
            id: data.contractId,
            tutorId: tutor.id,
            status: "ACTIVE",

            tutor: {
              status: "APPROVED",

              user: {
                status: "ACTIVE",
                role: "TUTOR",
              },
            },

            request: {
              status: "ASSIGNED",
            },
          },

          select: {
            id: true,
            startDate: true,
            endDate: true,
          },
        });

        if (!contract) {
          return "contract";
        }

        const start = formatSessionDate(
          contract.startDate
        );

        const end = contract.endDate
          ? formatSessionDate(contract.endDate)
          : null;

        if (
          data.date < start ||
          (end && data.date > end)
        ) {
          return "date";
        }

        const date = sessionDate(data.date);

        // Prevent an accidental duplicate form submission.
        const existing = await tx.sessionLog.findUnique({
          where: {
            id: data.submissionId,
          },

          select: {
            contractId: true,
          },
        });

        if (existing) {
          return "duplicate";
        }

        // Prevent a tutor from logging more than 24 hours
        // across all non-rejected sessions on one date.
        const daily = await tx.sessionLog.aggregate({
          where: {
            date,

            status: {
              not: "REJECTED",
            },

            contract: {
              tutorId: tutor.id,
            },
          },

          _sum: {
            hours: true,
          },
        });

        const hours = new Prisma.Decimal(data.hours);

        const total = (
          daily._sum.hours || new Prisma.Decimal(0)
        ).plus(hours);

        if (total.gt(24)) {
          return "hours";
        }

        await tx.sessionLog.create({
          data: {
            id: data.submissionId,
            contractId: contract.id,
            date,
            hours,
            lessonTaught: data.lessonTaught,
            extraNotes: data.extraNotes || null,
            status: "SUBMITTED",
          },
        });

        await tx.auditLog.create({
          data: {
            actorId: tutor.id,
            action: "SESSION_SUBMITTED",
            entityType: "SESSION_LOG",
            entityId: data.submissionId,

            details: {
              contractId: contract.id,
              date: data.date,
              hours: hours.toFixed(2),
            },
          },
        });

        return "success";
      },

      {
        isolationLevel:
          Prisma.TransactionIsolationLevel.Serializable,
      }
    );

  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      (
        error.code === "P2002" ||
        error.code === "P2034"
      )
    ) {
      redirect("/tutor/log?error=conflict");
    }

    throw error;
  }

  if (outcome !== "success") {
    redirect(
      "/tutor/log?error=" +
      encodeURIComponent(outcome)
    );
  }

  revalidatePath("/tutor/logs");
  revalidatePath("/admin/sessions");

  redirect("/tutor/logs?success=1");
}
