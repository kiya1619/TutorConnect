"use server";

import { db } from "@/lib/db";
import { requireRole } from "@/lib/access";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { Prisma } from "@prisma/client";
import { z } from "zod";

const childSchema = z.object({
  name: z.string().trim().min(2).max(100),
  age: z.coerce.number().int().min(1).max(25),
  grade: z.string().trim().min(1).max(50),
  school: z.string().trim().min(2).max(150),
  notes: z.string().trim().max(2000),
});

function childData(form: FormData) {
  return childSchema.safeParse({
    name: form.get("name"),
    age: form.get("age"),
    grade: form.get("grade"),
    school: form.get("school"),
    notes: form.get("notes") || "",
  });
}

export async function addChild(form: FormData) {
  const user = await requireRole("PARENT");

  const parsed = childData(form);

  if (!parsed.success) {
    redirect("/parent/children?error=invalid");
  }

  await db.child.create({
    data: {
      parentId: user.id,
      ...parsed.data,
    },
  });

  revalidatePath("/parent");
  revalidatePath("/parent/children");

  redirect("/parent/children?success=added");
}

export async function updateChild(form: FormData) {
  const user = await requireRole("PARENT");

  const parsed = childData(form);

  const childId = z.string().cuid().safeParse(
    form.get("childId")
  );

  if (!parsed.success || !childId.success) {
    redirect("/parent/children?error=invalid");
  }

  // Scope the update to the authenticated parent.
  const result = await db.child.updateMany({
    where: {
      id: childId.data,
      parentId: user.id,
    },

    data: parsed.data,
  });

  if (result.count !== 1) {
    redirect("/parent/children?error=unavailable");
  }

  revalidatePath("/parent");
  revalidatePath("/parent/children");

  redirect("/parent/children?success=updated");
}

const requestSchema = z.object({
  childId: z.string().cuid(),

  subject: z.string().trim().min(2).max(80),

  mode: z.enum(["HOME", "ONLINE"]),

  schedule: z.string().trim().min(3).max(1000),

  budget: z.string().trim()
    .regex(/^(0|[1-9]\d{0,8})(\.\d{1,2})?$/)
    .refine((value) =>
      !/^0(?:\.0{1,2})?$/.test(value)
    ),
});

export async function createTutorRequest(
  form: FormData
) {
  const user = await requireRole("PARENT");

  const parsed = requestSchema.safeParse({
    childId: form.get("childId"),
    subject: form.get("subject"),
    mode: form.get("mode"),
    schedule: form.get("schedule"),
    budget: form.get("budget"),
  });

  if (!parsed.success) {
    redirect("/parent/requests/new?error=invalid");
  }

  const data = parsed.data;

  const created = await db.$transaction(async (tx) => {
    // A parent can request tutoring only for their own child.
    const child = await tx.child.findFirst({
      where: {
        id: data.childId,
        parentId: user.id,
      },

      select: {
        id: true,
      },
    });

    if (!child) {
      return false;
    }

    await tx.tutorRequest.create({
      data: {
        parentId: user.id,
        childId: child.id,
        subject: data.subject,
        mode: data.mode,
        schedule: data.schedule,

        budget: new Prisma.Decimal(
          data.budget
        ),

        status: "OPEN",
      },
    });

    return true;
  });

  if (!created) {
    redirect("/parent/requests/new?error=child");
  }

  revalidatePath("/parent");
  revalidatePath("/parent/requests");
  revalidatePath("/admin/requests");

  redirect("/parent/requests?success=1");
}
