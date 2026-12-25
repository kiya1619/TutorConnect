"use server";

import bcrypt from "bcryptjs";
import { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/access";
import { normalizePassword } from "@/lib/password";
import { TUTOR_SUBJECTS } from "@/lib/subjects";

const baseSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(254),
  phone: z.string().trim().regex(/^\+?[0-9 ()-]{7,24}$/).refine((value) => {
    const digits = value.replace(/\D/g, "");
    return digits.length >= 7 && digits.length <= 15;
  }),
  password: z.string().min(3
    
  ).max(72).refine((value) => Buffer.byteLength(value, "utf8") <= 72),
});

function registrationError(path: string, message: string): never {
  redirect(`${path}?error=${encodeURIComponent(message)}`);
}

function passwordMatches(form: FormData, password: string, path: string) {
  if (password !== form.get("confirmPassword")) {
    registrationError(path, "Passwords do not match.");
  }
}

function duplicateEmail(error: unknown) {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002";
}

export async function createAdminParent(form: FormData) {
  const admin = await requireRole("ADMIN");
  const path = "/admin/register/parents";
  const parsed = baseSchema.extend({
    address: z.string().trim().min(3).max(300),
    city: z.string().trim().min(2).max(100),
  }).safeParse({
    name: form.get("name"),
    email: form.get("email"),
    phone: form.get("phone"),
    password: form.get("password"),
    address: form.get("address"),
    city: form.get("city"),
  });

  if (!parsed.success) registrationError(path, "Please check the parent account information.");
  passwordMatches(form, parsed.data.password, path);

  const email = parsed.data.email.toLowerCase();
  const passwordHash = await bcrypt.hash(normalizePassword(parsed.data.password), 12);
  try {
    await db.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          name: parsed.data.name,
          email,
          phone: parsed.data.phone,
          passwordHash,
          role: "PARENT",
          parent: { create: { address: parsed.data.address, city: parsed.data.city } },
        },
      });
      await tx.auditLog.create({
        data: {
          actorId: admin.id,
          action: "ADMIN_REGISTER_PARENT",
          entityType: "PARENT",
          entityId: user.id,
        },
      });
    });
  } catch (error) {
    if (duplicateEmail(error)) registrationError(path, "An account with this email already exists.");
    console.error("Admin parent registration failed.");
    registrationError(path, "Parent registration failed. Please try again.");
  }

  revalidatePath("/admin");
  revalidatePath("/admin/parents");
  redirect(`${path}?success=1`);
}

export async function createAdminTutor(form: FormData) {
  const admin = await requireRole("ADMIN");
  const path = "/admin/register/tutors";
  const subjects = [...new Set(form.getAll("subjects").filter((value): value is string => typeof value === "string"))];
  const parsed = baseSchema.extend({
    bio: z.string().trim().min(20).max(2500),
    area: z.string().trim().min(2).max(150),
    subjects: z.array(z.enum(TUTOR_SUBJECTS)).min(1).max(TUTOR_SUBJECTS.length),
    hourlyRate: z.string().trim().regex(/^(0|[1-9]\d{0,8})(\.\d{1,2})?$/).refine((value) => !/^0(?:\.0{1,2})?$/.test(value)),
  }).safeParse({
    name: form.get("name"),
    email: form.get("email"),
    phone: form.get("phone"),
    password: form.get("password"),
    bio: form.get("bio"),
    area: form.get("area"),
    subjects,
    hourlyRate: form.get("hourlyRate"),
  });

  if (!parsed.success) registrationError(path, "Please check the tutor account and profile information.");
  passwordMatches(form, parsed.data.password, path);

  const email = parsed.data.email.toLowerCase();
  const passwordHash = await bcrypt.hash(normalizePassword(parsed.data.password), 12);
  try {
    await db.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          name: parsed.data.name,
          email,
          phone: parsed.data.phone,
          passwordHash,
          role: "TUTOR",
          tutor: {
            create: {
              bio: parsed.data.bio,
              area: parsed.data.area,
              subjects: parsed.data.subjects,
              hourlyRate: new Prisma.Decimal(parsed.data.hourlyRate),
              status: "APPROVED",
            },
          },
        },
      });
      await tx.auditLog.create({
        data: {
          actorId: admin.id,
          action: "ADMIN_REGISTER_TUTOR",
          entityType: "TUTOR",
          entityId: user.id,
          details: { status: "APPROVED" },
        },
      });
    });
  } catch (error) {
    if (duplicateEmail(error)) registrationError(path, "An account with this email already exists.");
    console.error("Admin tutor registration failed.");
    registrationError(path, "Tutor registration failed. Please try again.");
  }

  revalidatePath("/admin");
  revalidatePath("/admin/tutors");
  redirect(`${path}?success=1`);
}
