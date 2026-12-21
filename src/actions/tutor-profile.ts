"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/access";
import { db } from "@/lib/db";
import {
  storage,
  DocumentValidationError,
} from "@/lib/storage";

export async function updateTutorProfilePicture(form: FormData) {
  const tutor = await requireRole("TUTOR");
  const file = form.get("profilePicture");

  if (!(file instanceof File) || file.size <= 0) {
    redirect("/tutor?error=picture");
  }

  let stored;

  try {
    stored = await storage.save(file, false, true);
  } catch (error) {
    if (error instanceof DocumentValidationError) {
      redirect("/tutor?error=picture");
    }

    throw error;
  }

  const current = await db.tutor.findUnique({
    where: { userId: tutor.id },
    select: { profilePicture: true },
  });

  await db.tutor.update({
    where: { userId: tutor.id },
    data: { profilePicture: stored.filePath },
  });

  if (current?.profilePicture) {
    await storage.remove(current.profilePicture);
  }

  revalidatePath("/");
  revalidatePath("/tutor");

  redirect("/tutor?success=picture");
}
