"use server";

import { db } from "@/lib/db";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { Prisma } from "@prisma/client";
import { redirect } from "next/navigation";

const coordinate = (maximum: number) =>
  z.string().trim().refine((value) => {
    if (value === "") return true;

    if (!/^-?\d{1,3}(\.\d{1,6})?$/.test(value)) {
      return false;
    }

    return Math.abs(Number(value)) <= maximum;
  });

const schema = z.object({
  name: z.string().trim().min(2).max(100),

  email: z.string().trim().email().max(254),

  phone: z.string().trim()
    .regex(/^\+?[0-9 ()-]{7,24}$/)
    .refine((value) => {
      const digits = value.replace(/\D/g, "");
      return digits.length >= 7 && digits.length <= 15;
    }),

  password: z.string().min(10).max(72)
    .refine((value) =>
      Buffer.byteLength(value, "utf8") <= 72
    ),

  address: z.string().trim().min(3).max(300),

  city: z.string().trim().min(2).max(100),

  latitude: coordinate(90),

  longitude: coordinate(180),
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
    latitude: form.get("latitude") || "",
    longitude: form.get("longitude") || "",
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

  if (Boolean(data.latitude) !== Boolean(data.longitude)) {
    registrationError(
      "Provide both coordinates or leave both empty."
    );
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

            latitude: data.latitude
              ? new Prisma.Decimal(data.latitude)
              : null,

            longitude: data.longitude
              ? new Prisma.Decimal(data.longitude)
              : null,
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
