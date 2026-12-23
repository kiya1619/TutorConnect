"use server";

import { z } from "zod";
import { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/access";
import { sendTelegramTutorMessage } from "@/actions/reports";
import { createParentNotification } from "@/lib/notifications";

const dateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

export async function previewPayout(formData: FormData) {
  await requireRole("ADMIN");
  const parsed = z.object({
    tutorId: z.string().cuid(),
    fromDate: dateSchema,
    toDate: dateSchema,
  }).safeParse({
    tutorId: formData.get("tutorId"),
    fromDate: formData.get("fromDate"),
    toDate: formData.get("toDate"),
  });

  if (!parsed.success || parsed.data.fromDate > parsed.data.toDate) {
    return { error: "Choose a tutor and a valid date range." } as const;
  }

  const sessions = await db.sessionLog.findMany({
    where: {
      date: {
        gte: new Date(`${parsed.data.fromDate}T00:00:00.000Z`),
        lte: new Date(`${parsed.data.toDate}T00:00:00.000Z`),
      },
      contract: { tutorId: parsed.data.tutorId },
    },
    select: {
      id: true,
      date: true,
      hours: true,
      status: true,
      tutorAmount: true,
      payoutId: true,
      contract: { select: { request: { select: { subject: true, child: { select: { name: true } } } } } },
    },
    orderBy: [{ date: "asc" }, { createdAt: "asc" }],
  });

  const eligible = sessions.filter((session) => session.status === "APPROVED" && !session.payoutId);
  const totalHours = eligible.reduce((sum, session) => sum + Number(session.hours), 0);
  const tutorAmount = eligible.reduce((sum, session) => sum + Number(session.tutorAmount || 0), 0);

  return {
    sessions: sessions.map((session) => ({
      id: session.id,
      date: session.date.toISOString().slice(0, 10),
      hours: session.hours.toFixed(2),
      status: session.status,
      tutorAmount: session.tutorAmount?.toFixed(2) ?? "0.00",
      included: session.status === "APPROVED" && !session.payoutId,
      childName: session.contract.request.child.name,
      subject: session.contract.request.subject,
    })),
    totalHours: totalHours.toFixed(2),
    tutorAmount: tutorAmount.toFixed(2),
    includedCount: eligible.length,
  };
}

export async function createPayout(formData: FormData) {
  await requireRole("ADMIN");

  const parsed = z.object({
    tutorId: z.string().cuid(),
    fromDate: dateSchema,
    toDate: dateSchema,
  }).safeParse({
    tutorId: formData.get("tutorId"),
    fromDate: formData.get("fromDate"),
    toDate: formData.get("toDate"),
  });

  if (!parsed.success || parsed.data.fromDate > parsed.data.toDate) {
    redirect("/admin/finance?error=invalid");
  }

  const fromDate = new Date(`${parsed.data.fromDate}T00:00:00.000Z`);
  const toDate = new Date(`${parsed.data.toDate}T00:00:00.000Z`);

  await db.$transaction(async (tx) => {
    const sessions = await tx.sessionLog.findMany({
      where: {
        status: "APPROVED",
        payoutId: null,
        date: { gte: fromDate, lte: toDate },
        contract: { tutorId: parsed.data.tutorId },
      },
      select: {
        id: true,
        hours: true,
        billedAmount: true,
        tutorAmount: true,
        adminAmount: true,
      },
    });

    if (sessions.length === 0) {
      redirect("/admin/finance?error=no-sessions");
    }

    const totalHours = sessions.reduce((sum, session) => sum.add(session.hours), new Prisma.Decimal(0));
    const totalBilled = sessions.reduce((sum, session) => sum.add(session.billedAmount || 0), new Prisma.Decimal(0));
    const tutorAmount = sessions.reduce((sum, session) => sum.add(session.tutorAmount || 0), new Prisma.Decimal(0));
    const adminAmount = sessions.reduce((sum, session) => sum.add(session.adminAmount || 0), new Prisma.Decimal(0));

    const payout = await tx.payout.create({
      data: {
        tutorId: parsed.data.tutorId,
        fromDate,
        toDate,
        totalHours,
        totalBilled,
        tutorAmount,
        adminAmount,
        status: "CREATED",
      },
    });

    await tx.sessionLog.updateMany({
      where: { id: { in: sessions.map((session) => session.id) } },
      data: { payoutId: payout.id },
    });
  });

  revalidatePath("/admin/finance");
  revalidatePath("/tutor/earnings");
  redirect("/admin/finance?success=payout-created");
}

export async function markPayoutPaid(formData: FormData) {
  await requireRole("ADMIN");

  const payoutId = z.string().cuid().safeParse(formData.get("payoutId"));
  const method = z.string().trim().min(2).max(100).safeParse(formData.get("method"));

  if (!payoutId.success || !method.success) {
    redirect("/admin/finance?error=invalid");
  }

  const payout = await db.payout.update({
    where: { id: payoutId.data },
    data: {
      status: "PAID",
      paidAt: new Date(),
      method: method.data,
    },
  });

  await sendTelegramTutorMessage(
    payout.tutorId,
    `አስተማሪ ለልጄ: Your payout was marked paid. Amount: ${payout.tutorAmount.toFixed(2)}. Method: ${method.data}.`
  );

  revalidatePath("/admin/finance");
  revalidatePath("/tutor/earnings");
  redirect("/admin/finance?success=payout-paid");
}

export async function recordParentPayment(formData: FormData) {
  await requireRole("ADMIN");

  const parsed = z.object({
    parentId: z.string().cuid(),
    fromDate: dateSchema,
    toDate: dateSchema,
    amount: z.string().regex(/^\d+(\.\d{1,2})?$/),
    method: z.string().trim().min(2).max(100),
    reference: z.string().trim().max(200),
  }).safeParse({
    parentId: formData.get("parentId"),
    fromDate: formData.get("fromDate"),
    toDate: formData.get("toDate"),
    amount: formData.get("amount"),
    method: formData.get("method"),
    reference: formData.get("reference") || "",
  });

  if (!parsed.success || parsed.data.fromDate > parsed.data.toDate) {
    redirect("/admin/finance?error=invalid");
  }

  await db.parentPayment.create({
    data: {
      parentId: parsed.data.parentId,
      fromDate: new Date(`${parsed.data.fromDate}T00:00:00.000Z`),
      toDate: new Date(`${parsed.data.toDate}T00:00:00.000Z`),
      amount: new Prisma.Decimal(parsed.data.amount),
      method: parsed.data.method,
      reference: parsed.data.reference,
      paidAt: new Date(),
    },
  });

  await createParentNotification({
    parentId: parsed.data.parentId,
    type: "PARENT_PAYMENT_RECORDED",
    title: "Parent payment recorded",
    message:
      `A payment of ${parsed.data.amount} was recorded for your account.`,
    href: "/parent/sessions",
  });

  revalidatePath("/admin/finance");
  revalidatePath("/parent/sessions");
  redirect("/admin/finance?success=payment-recorded");
}
