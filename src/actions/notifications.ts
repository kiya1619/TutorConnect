"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireUser } from "@/lib/access";

const readSchema = z.object({
  category: z.string().trim().min(1).max(100),
  count: z.coerce.number().int().min(0).max(9999),
  href: z.enum([
    "/admin?status=PENDING",
    "/admin/requests",
    "/admin/sessions",
    "/parent/requests",
    "/parent/tutors",
    "/tutor",
    "/tutor/contracts",
    "/tutor/logs",
    "/tutor/logs?status=SUBMITTED",
  ]),
});

export async function markNotificationRead(formData: FormData) {
  const user = await requireUser();
  const result = readSchema.safeParse({
    category: formData.get("category"),
    count: formData.get("count"),
    href: formData.get("href"),
  });

  if (!result.success) {
    redirect("/dashboard");
  }

  const cookieStore = await cookies();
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
