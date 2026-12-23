"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { db } from "@/lib/db";
import { requireRole } from "@/lib/access";
import { sendTelegramTutorMessage } from "@/actions/reports";

const reviewSchema = z.object({
  tutorId: z.string().cuid(),
  decision: z.enum(["APPROVED", "REJECTED"]),
  reason: z.string().trim().max(1000),
});

export async function reviewTutor(form: FormData) {
  const admin = await requireRole("ADMIN");

  const result = reviewSchema.safeParse({
    tutorId: form.get("tutorId"),
    decision: form.get("decision"),
    reason: form.get("reason") || "",
  });

  if (!result.success) {
    redirect("/admin?error=invalid");
  }

  const { tutorId, decision, reason } = result.data;

  if (decision === "REJECTED" && reason.length < 5) {
    redirect("/admin?error=reason");
  }

  const updated = await db.$transaction(
    async (tx) => {
      const result = await tx.tutor.updateMany({
        where: {
          userId: tutorId,
          status: "PENDING",
        },

        data: {
          status: decision,
          rejectReason:
            decision === "REJECTED" ? reason : null,
        },
      });

      if (result.count !== 1) {
        return false;
      }

      await tx.auditLog.create({
        data: {
          actorId: admin.id,
          action: `TUTOR_${decision}`,
          entityType: "TUTOR",
          entityId: tutorId,

          details: {
            decision,
            reason:
              decision === "REJECTED" ? reason : null,
          },
        },
      });

      return true;
    }
  );

  revalidatePath("/admin");
  revalidatePath("/tutor");

  if (!updated) {
    redirect("/admin?error=reviewed");
  }

  await sendTelegramTutorMessage(
    tutorId,
    decision === "APPROVED"
      ? "አስተማሪ ለልጄ: Your tutor application was approved. You are now eligible for tutoring assignments."
      : `አስተማሪ ለልጄ: Your tutor application was rejected.${reason ? ` Reason: ${reason}` : ""}`
  );

  redirect(
    `/admin?status=${decision}&tutorId=${tutorId}&success=1`
  );
}

export async function setTutorAccountStatus(form: FormData) {
  const admin = await requireRole("ADMIN");
  const parsed = z.object({
    tutorId: z.string().cuid(),
    status: z.enum(["ACTIVE", "SUSPENDED"]),
  }).safeParse({
    tutorId: form.get("tutorId"),
    status: form.get("status"),
  });

  if (!parsed.success) {
    redirect("/admin/tutors?error=invalid");
  }

  const updated = await db.$transaction(async (tx) => {
    const result = await tx.user.updateMany({
      where: { id: parsed.data.tutorId, role: "TUTOR" },
      data: { status: parsed.data.status },
    });
    if (result.count !== 1) return false;

    await tx.auditLog.create({
      data: {
        actorId: admin.id,
        action: `TUTOR_ACCOUNT_${parsed.data.status}`,
        entityType: "TUTOR",
        entityId: parsed.data.tutorId,
      },
    });
    return true;
  });

  if (!updated) redirect("/admin/tutors?error=not-found");

  revalidatePath("/admin/tutors");
  revalidatePath("/admin");
  revalidatePath("/");
  redirect(`/admin/tutors?success=account${parsed.data.status === "SUSPENDED" ? "Disabled" : "Enabled"}`);
}
