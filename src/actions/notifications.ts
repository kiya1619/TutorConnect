"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireUser } from "@/lib/access";
import { db } from "@/lib/db";

const readSchema = z.object({
  category: z.string().trim().min(1).max(100),
  count: z.coerce.number().int().min(0).max(9999),
  href: z.enum([
    "/admin?status=PENDING",
    "/admin/contracts",
    "/admin/requests",
    "/admin/sessions",
    "/admin/tutors",
    "/parent/sessions",
    "/parent/requests",
    "/parent/sessions",
    "/parent/tutors",
    "/tutor",
    "/tutor/contracts",
    "/tutor/logs",
    "/tutor/logs?status=SUBMITTED",
  ]),
  notificationId: z.string().cuid().optional(),
});

export async function markNotificationRead(formData: FormData) {
  const user = await requireUser();
  const result = readSchema.safeParse({
    category: formData.get("category"),
    count: formData.get("count"),
    href: formData.get("href"),
    notificationId: formData.get("notificationId") || undefined,
  });

  if (!result.success) {
    redirect("/dashboard");
  }

  const cookieStore = await cookies();

  if (result.data.notificationId) {
    await db.notification.updateMany({
      where: {
        id: result.data.notificationId,
        userId: user.id,
        readAt: null,
      },
      data: { readAt: new Date() },
    });

    redirect(result.data.href);
  }

  const cookieName = `notifications_read_${user.id}`;
  const existing = cookieStore.get(cookieName)?.value;

  let baselines: Record<string, number> = {};
  if (existing) {
    try {
      baselines = JSON.parse(existing);
    } catch {
      baselines = {};
    }
  }

  baselines[result.data.category] = result.data.count;

  cookieStore.set(cookieName, JSON.stringify(baselines), {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });

  redirect(result.data.href);
}
