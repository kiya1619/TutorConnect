"use server";

import { requireRole } from "@/lib/access";
import { db } from "@/lib/db";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { sendTelegramTutorMessage } from "@/actions/reports";

const dateSchema = z.string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .refine((value) => {
    const parsed = new Date(
      `${value}T00:00:00.000Z`
    );

    return (
      !Number.isNaN(parsed.getTime()) &&
      parsed.toISOString().slice(0, 10) === value &&
      value >= "1900-01-01"
    );
  });

const contractEditSchema = z.object({
  contractId: z.string().cuid(),
  startDate: dateSchema,
});

const assignmentSchema = z.object({
  requestId: z.string().cuid(),
  tutorId: z.string().cuid(),

  hourlyRate: z.string()
    .trim()
    .regex(/^(0|[1-9]\d{0,8})(\.\d{1,2})?$/)
    .refine((value) =>
      !/^0(?:\.0{1,2})?$/.test(value)
    ),

  commissionPercent: z.string()
    .trim()
    .regex(/^(?:100(?:\.0{1,2})?|(?:0|[1-9]\d?)(?:\.\d{1,2})?)$/),

  startDate: dateSchema,
});

export async function updateContractStartDate(form: FormData) {
  const admin = await requireRole("ADMIN");

  const result = contractEditSchema.safeParse({
    contractId: form.get("contractId"),
    startDate: form.get("startDate"),
  });

  if (!result.success) {
    redirect("/admin/contracts?error=invalid");
  }

  const data = result.data;
  const newStartDate = new Date(
    `${data.startDate}T00:00:00.000Z`
  );

  try {
    await db.$transaction(async (tx) => {
      const contract = await tx.contract.findUnique({
        where: { id: data.contractId },
        select: {
          startDate: true,
          endDate: true,
        },
      });

      if (!contract) {
        redirect("/admin/contracts?error=not-found");
      }

      if (
        contract.endDate &&
        newStartDate > contract.endDate
      ) {
        redirect("/admin/contracts?error=end-date");
      }

      await tx.contract.update({
        where: { id: data.contractId },
        data: { startDate: newStartDate },
      });

      await tx.auditLog.create({
        data: {
          actorId: admin.id,
          action: "CONTRACT_START_DATE_UPDATED",
          entityType: "CONTRACT",
          entityId: data.contractId,
          details: {
            previousStartDate:
              contract.startDate.toISOString().slice(0, 10),
            startDate: data.startDate,
          },
        },
      });
    });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2025"
    ) {
      redirect("/admin/contracts?error=not-found");
    }

    throw error;
  }

  revalidatePath("/admin/contracts");
  revalidatePath("/tutor/contracts");
  revalidatePath("/tutor/log");
  revalidatePath("/tutor/logs");

  redirect("/admin/contracts?success=start-date");
}

export async function assignTutor(form: FormData) {
  const admin = await requireRole("ADMIN");

  const result = assignmentSchema.safeParse({
    requestId: form.get("requestId"),
    tutorId: form.get("tutorId"),
    hourlyRate: form.get("hourlyRate"),
    commissionPercent: form.get("commissionPercent"),
    startDate: form.get("startDate"),
  });

  if (!result.success) {
    redirect("/admin/requests?error=invalid");
  }

  const data = result.data;

  let assigned = false;

  try {
    assigned = await db.$transaction(
      async (tx) => {
        const request = await tx.tutorRequest.findFirst({
          where: {
            id: data.requestId,
            status: "OPEN",
            parent: {
              user: {
                status: "ACTIVE",
                role: "PARENT",
              },
            },
          },

          include: {
            parent: {
              select: {
                city: true,
                address: true,
              },
            },

            child: {
              select: {
                parentId: true,
              },
            },
          },
        });

        if (
          !request ||
          request.child.parentId !== request.parentId
        ) {
          return false;
        }

        // Never trust tutor IDs submitted by a form.
        // Recheck approval and active status server-side.
        const tutor = await tx.tutor.findFirst({
          where: {
            userId: data.tutorId,
            status: "APPROVED",

            user: {
              role: "TUTOR",
              status: "ACTIVE",
            },
          },

          select: {
            userId: true,
            area: true,
            subjects: true,
          },
        });

        if (!tutor) {
          return false;
        }

        // Claim the request before creating its contract.
        // This prevents two assignments for the same request.
        const claimed = await tx.tutorRequest.updateMany({
          where: {
            id: request.id,
            status: "OPEN",
          },

          data: {
            status: "ASSIGNED",
          },
        });

        if (claimed.count !== 1) {
          return false;
        }

        const contract = await tx.contract.create({
          data: {
            requestId: request.id,
            parentId: request.parentId,
            tutorId: tutor.userId,

            hourlyRate: new Prisma.Decimal(
              data.hourlyRate
            ),

            commissionPercent: new Prisma.Decimal(
              data.commissionPercent
            ),

            startDate: new Date(
              `${data.startDate}T00:00:00.000Z`
            ),

            status: "ACTIVE",
          },
        });

        await tx.auditLog.create({
          data: {
            actorId: admin.id,
            action: "CONTRACT_CREATED",
            entityType: "CONTRACT",
            entityId: contract.id,

            details: {
              requestId: request.id,
              tutorId: tutor.userId,
              hourlyRate: data.hourlyRate,
              commissionPercent: data.commissionPercent,
              startDate: data.startDate,
            },
          },
        });

        return true;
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
      redirect("/admin/requests?error=conflict");
    }

    throw error;
  }

  if (!assigned) {
    redirect("/admin/requests?error=unavailable");
  }

  const assignedRequest = await db.tutorRequest.findUnique({
    where: { id: data.requestId },
    select: { subject: true },
  });

  await sendTelegramTutorMessage(
    data.tutorId,
    `TutorConnect: A new contract was assigned to you. Subject: ${assignedRequest?.subject || "Tutoring contract"}. Start date: ${data.startDate}.`
  );

  revalidatePath("/admin/requests");
  revalidatePath("/admin/contracts");
  revalidatePath("/parent");
  revalidatePath("/parent/requests");
  revalidatePath("/parent/tutors");
  revalidatePath("/tutor/contracts");

  redirect("/admin/contracts?success=assigned");
}
