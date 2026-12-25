"use server";

import { requireRole } from "@/lib/access";
import { db } from "@/lib/db";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { sendTelegramTutorMessage } from "@/actions/reports";
import { createParentNotification } from "@/lib/notifications";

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

const terminateContractSchema = z.object({
  contractId: z.string().cuid(),
  comment: z.string().trim().max(1000),
});

const completeContractSchema = z.object({
  contractId: z.string().cuid(),
});

const ratingSchema = z.object({
  contractId: z.string().cuid(),
  stars: z.coerce.number().int().min(1).max(5),
  comment: z.string().trim().max(2000),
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

export async function terminateContract(form: FormData) {
  const admin = await requireRole("ADMIN");

  const result = terminateContractSchema.safeParse({
    contractId: form.get("contractId"),
    comment: form.get("comment") || "",
  });

  if (!result.success) {
    redirect("/admin/contracts?error=invalid");
  }

  const today = new Date();
  const endDate = new Date(Date.UTC(
    today.getUTCFullYear(),
    today.getUTCMonth(),
    today.getUTCDate()
  ));

  const notificationTarget: {
    value:
      | { parentId: string; subject: string }
      | null;
  } = { value: null };

  try {
    await db.$transaction(async (tx) => {
      const contract = await tx.contract.findUnique({
        where: { id: result.data.contractId },
        select: {
          status: true,
          requestId: true,
          parentId: true,
          tutorId: true,
          request: {
            select: {
              subject: true,
            },
          },
        },
      });

      if (!contract || contract.status !== "ACTIVE") {
        redirect("/admin/contracts?error=unavailable");
      }

      notificationTarget.value = {
        parentId: contract.parentId,
        subject: contract.request.subject,
      };

      await tx.contract.update({
        where: { id: result.data.contractId },
        data: {
          status: "CANCELLED",
          endDate,
        },
      });

      await tx.tutorRequest.update({
        where: { id: contract.requestId },
        data: { status: "CLOSED" },
      });

      await tx.auditLog.create({
        data: {
          actorId: admin.id,
          action: "CONTRACT_TERMINATED",
          entityType: "CONTRACT",
          entityId: result.data.contractId,
          details: {
            parentId: contract.parentId,
            tutorId: contract.tutorId,
            requestId: contract.requestId,
            endDate: endDate.toISOString().slice(0, 10),
            comment: result.data.comment || null,
          },
        },
      });
    });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2025"
    ) {
      redirect("/admin/contracts?error=unavailable");
    }

    throw error;
  }

  if (notificationTarget.value) {
    await createParentNotification({
      parentId: notificationTarget.value.parentId,
      type: "CONTRACT_TERMINATED",
      title: "Tutor contract terminated",
      message:
        `Your tutor contract for ${notificationTarget.value.subject} was terminated.${result.data.comment ? ` Comment: ${result.data.comment}` : ""}`,
      href: "/parent/tutors",
    });
  }

  revalidatePath("/admin/contracts");
  revalidatePath("/parent");
  revalidatePath("/parent/requests");
  revalidatePath("/parent/tutors");
  revalidatePath("/tutor/contracts");

  redirect("/admin/contracts?success=terminated");
}

export async function completeContract(form: FormData) {
  const admin = await requireRole("ADMIN");

  const result = completeContractSchema.safeParse({
    contractId: form.get("contractId"),
  });

  if (!result.success) {
    redirect("/admin/contracts?error=invalid");
  }

  const today = new Date();
  const endDate = new Date(Date.UTC(
    today.getUTCFullYear(),
    today.getUTCMonth(),
    today.getUTCDate()
  ));

  const notificationTarget: {
    value: { parentId: string; subject: string } | null;
  } = { value: null };

  try {
    await db.$transaction(async (tx) => {
      const contract = await tx.contract.findUnique({
        where: { id: result.data.contractId },
        select: {
          status: true,
          requestId: true,
          parentId: true,
          tutorId: true,
          request: { select: { subject: true } },
        },
      });

      if (!contract || contract.status !== "ACTIVE") {
        redirect("/admin/contracts?error=unavailable");
      }

      notificationTarget.value = {
        parentId: contract.parentId,
        subject: contract.request.subject,
      };

      await tx.contract.update({
        where: { id: result.data.contractId },
        data: { status: "COMPLETED", endDate },
      });

      await tx.tutorRequest.update({
        where: { id: contract.requestId },
        data: { status: "CLOSED" },
      });

      await tx.auditLog.create({
        data: {
          actorId: admin.id,
          action: "CONTRACT_COMPLETED",
          entityType: "CONTRACT",
          entityId: result.data.contractId,
          details: {
            parentId: contract.parentId,
            tutorId: contract.tutorId,
            requestId: contract.requestId,
            endDate: endDate.toISOString().slice(0, 10),
          },
        },
      });
    });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2025"
    ) {
      redirect("/admin/contracts?error=unavailable");
    }

    throw error;
  }

  if (notificationTarget.value) {
    await createParentNotification({
      parentId: notificationTarget.value.parentId,
      type: "CONTRACT_COMPLETED",
      title: "Tutor contract completed",
      message: `Your tutor contract for ${notificationTarget.value.subject} was completed successfully.`,
      href: "/parent/tutors",
    });
  }

  revalidatePath("/admin/contracts");
  revalidatePath("/parent");
  revalidatePath("/parent/requests");
  revalidatePath("/parent/tutors");
  revalidatePath("/tutor/contracts");

  redirect("/admin/contracts?success=completed");
}

export async function rateTutor(form: FormData) {
  const parent = await requireRole("PARENT");

  const result = ratingSchema.safeParse({
    contractId: form.get("contractId"),
    stars: form.get("stars"),
    comment: form.get("comment") || "",
  });

  if (!result.success) {
    redirect("/parent/tutors?error=rating");
  }

  let tutorName = "";

  try {
    await db.$transaction(async (tx) => {
      const contract = await tx.contract.findFirst({
        where: {
          id: result.data.contractId,
          parentId: parent.id,
          status: "CANCELLED",
          rating: null,
        },
        select: {
          tutorId: true,
        },
      });

      if (!contract) {
        redirect("/parent/tutors?error=unavailable");
      }

      const tutor = await tx.tutor.findUnique({
        where: { userId: contract.tutorId },
        select: {
          ratingAverage: true,
          ratingCount: true,
          user: {
            select: {
              name: true,
            },
          },
        },
      });

      if (!tutor) {
        redirect("/parent/tutors?error=unavailable");
      }

      tutorName = tutor.user.name;

      await tx.rating.create({
        data: {
          contractId: result.data.contractId,
          parentId: parent.id,
          tutorId: contract.tutorId,
          stars: result.data.stars,
          comment: result.data.comment || null,
        },
      });

      const newCount = tutor.ratingCount + 1;
      const newAverage = tutor.ratingAverage
        .mul(tutor.ratingCount)
        .plus(result.data.stars)
        .div(newCount)
        .toDecimalPlaces(2);

      await tx.tutor.update({
        where: { userId: contract.tutorId },
        data: {
          ratingAverage: newAverage,
          ratingCount: newCount,
        },
      });
    });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      redirect("/parent/tutors?error=rating-exists");
    }

    await createParentNotification({
      parentId: parent.id,
      type: "TUTOR_RATING_SUBMITTED",
      title: "Tutor rating submitted",
      message:
        `Your rating for ${tutorName || "the tutor"} was submitted.`,
      href: "/parent/tutors",
    });

    throw error;
  }

  revalidatePath("/parent/tutors");
  revalidatePath("/tutor");

  redirect("/parent/tutors?success=rating");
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
    select: {
      subject: true,
      parentId: true,
      mode: true,
      child: {
        select: {
          name: true,
        },
      },
      contract: {
        select: {
          hourlyRate: true,
          startDate: true,
          tutor: {
            select: {
              profilePicture: true,
              user: {
                select: {
                  name: true,
                },
              },
            },
          },
        },
      },
    },
  });

  await sendTelegramTutorMessage(
    data.tutorId,
    `አስተማሪ ለልጄ: A new contract was assigned to you. Subject: ${assignedRequest?.subject || "Tutoring contract"}. Start date: ${data.startDate}.`
  );

  if (assignedRequest) {
    const tutor = assignedRequest.contract?.tutor;
    const tutorName =
      tutor?.user.name || "Your assigned tutor";
    const hourlyRate =
      assignedRequest.contract?.hourlyRate.toFixed(2)
      || data.hourlyRate;
    const startDate =
      assignedRequest.contract?.startDate
        .toISOString()
        .slice(0, 10) || data.startDate;
    const currency =
      process.env.DEFAULT_CURRENCY || "USD";

    const message =
      `Tutor: ${tutorName}\n` +
      `Subject: ${assignedRequest.subject}\n` +
      `Child: ${assignedRequest.child.name}\n` +
      `Mode: ${assignedRequest.mode}\n` +
      `Hourly rate: ${currency} ${hourlyRate}\n` +
      `Start date: ${startDate}`;

    await createParentNotification({
      parentId: assignedRequest.parentId,
      type: "CONTRACT_ASSIGNED",
      title: "Tutor assigned",
      message,
      href: "/parent/tutors",
      profilePicture: tutor?.profilePicture,
    });
  }

  revalidatePath("/admin/requests");
  revalidatePath("/admin/contracts");
  revalidatePath("/parent");
  revalidatePath("/parent/requests");
  revalidatePath("/parent/tutors");
  revalidatePath("/tutor/contracts");

  redirect("/admin/contracts?success=assigned");
}
