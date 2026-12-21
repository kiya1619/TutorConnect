"use server";

import { db } from "@/lib/db";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { Prisma } from "@prisma/client";
import { redirect } from "next/navigation";

const schema = z.object({
  name: z.string().trim().min(2).max(100),

  email: z.string().trim().email().max(254),

  phone: z.string().trim()
    .regex(/^\+?[0-9 ()-]{7,24}$/)
    .refine((value) => {
      const digits = value.replace(/\D/g, "");
      return digits.length >= 7 && digits.length <= 15;
    }),

  password: z.string().min(3).max(72)
    .refine((value) =>
      Buffer.byteLength(value, "utf8") <= 72
    ),

  address: z.string().trim().min(3).max(300),

  city: z.string().trim().min(2).max(100),

});

function registrationError(message: string): never {
  redirect(
    "/register/parent?error=" +
    encodeURIComponent(message)
  );
}

export async function registerParent(form: FormData) {
  const result = schema.safeParse({
    name: form.get("name"),
    email: form.get("email"),
    phone: form.get("phone"),
    password: form.get("password"),
    address: form.get("address"),
    city: form.get("city"),
  });

  if (!result.success) {
    const field = result.error.issues[0]?.path[0];

    registrationError(
      `Please check your ${String(field || "registration")} information.`
    );
  }

  const data = result.data;

  if (data.password !== form.get("confirmPassword")) {
    registrationError("Passwords do not match.");
  }

  const email = data.email.toLowerCase();

  const existing = await db.user.findUnique({
    where: { email },
    select: { id: true },
  });

  if (existing) {
    registrationError(
      "An account with this email already exists."
    );
  }

  const passwordHash = await bcrypt.hash(
    data.password,
    12
  );

  try {
    await db.user.create({
      data: {
        name: data.name,
        email,
        phone: data.phone,
        passwordHash,
        role: "PARENT",

        parent: {
          create: {
            address: data.address,
            city: data.city,
          },
        },
      },
    });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      registrationError(
        "An account with this email already exists."
      );
    }

    throw error;
  }

  redirect("/login?parentRegistered=1");
}
