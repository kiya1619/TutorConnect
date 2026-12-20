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
      ? "TutorConnect: Your tutor application was approved. You are now eligible for tutoring assignments."
      : `TutorConnect: Your tutor application was rejected.${reason ? ` Reason: ${reason}` : ""}`
  );

  redirect(
    `/admin?status=${decision}&tutorId=${tutorId}&success=1`
  );
}
