"use server";

import { z } from "zod";
import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";

import {
  DocumentType,
  Prisma,
} from "@prisma/client";

import { db } from "@/lib/db";

import {
  storage,
  DocumentValidationError,
  type StoredDocument,
} from "@/lib/storage";
import { normalizePassword } from "@/lib/password";
import { TUTOR_SUBJECTS } from "@/lib/subjects";

const currentYear = new Date().getFullYear();

const educationSchema = z.object({
  degree: z.string().trim().min(2).max(150),
  institution: z.string().trim().min(2).max(180),
  year: z.coerce.number().int().min(1950).max(currentYear),
});

const registrationSchema = z.object({
  name: z.string().trim().min(2).max(100),

  email: z.string().trim().email().max(254),

  phone: z.string().trim().regex(
    /^\+?[0-9 ()-]{7,24}$/
  ).refine(
    (value) => {
      const digits = value.replace(/\D/g, "");
      return digits.length >= 7 && digits.length <= 15;
    }
  ),

  password: z.string().min(1),

  bio: z.string().trim().min(20).max(2500),

  area: z.string().trim().min(2).max(150),

  subjects: z.array(z.enum(TUTOR_SUBJECTS)).min(1).max(TUTOR_SUBJECTS.length),

  hourlyRate: z.string().trim().regex(
    /^(0|[1-9]\d{0,8})(\.\d{1,2})?$/
  ).refine(
    (value) => !/^0(?:\.0{1,2})?$/.test(value)
  ),

  education: z.array(educationSchema).min(1).max(5),
});

function registrationError(message: string): never {
  redirect(
    "/register/tutor?error=" +
    encodeURIComponent(message)
  );
}

export async function registerTutor(form: FormData) {
  const education = [];

  for (let i = 0; i < 5; i++) {
    const degree = String(
      form.get(`degree_${i}`) ?? ""
    ).trim();

    const institution = String(
      form.get(`institution_${i}`) ?? ""
    ).trim();

    const year = String(
      form.get(`year_${i}`) ?? ""
    ).trim();

    if (degree || institution || year) {
      education.push({
        degree,
        institution,
        year,
      });
    }
  }

  const subjectAliases: Record<string, typeof TUTOR_SUBJECTS[number]> = {
    mathematics: "Math",
  };
  const allowedSubjects = new Map(
    TUTOR_SUBJECTS.map((subject) => [subject.toLowerCase(), subject]),
  );
  const subjects = [
    ...new Set(
      form.getAll("subjects")
        .filter((item): item is string => typeof item === "string")
        .flatMap((item) => item.split(","))
        .map((item) => item.trim())
        .filter(Boolean)
        .map((item) => allowedSubjects.get(item.toLowerCase()) || subjectAliases[item.toLowerCase()])
        .filter((item): item is typeof TUTOR_SUBJECTS[number] => Boolean(item)),
    ),
  ];

  const parsed = registrationSchema.safeParse({
    name: form.get("name"),
    email: form.get("email"),
    phone: form.get("phone"),
    password: form.get("password"),
    bio: form.get("bio"),
    area: form.get("area"),
    hourlyRate: form.get("hourlyRate"),
    subjects,
    education,
  });

  if (!parsed.success) {
    const field = parsed.error.issues[0]?.path[0];

    registrationError(
      `Please check your ${String(field || "registration")} information.`
    );
  }

  const data = parsed.data;

  if (data.password !== form.get("confirmPassword")) {
    registrationError("Passwords do not match.");
  }

  const idFile = form.get("idDocument");
  const cvFile = form.get("cvDocument");

  const certificates = form.getAll("certificates")
    .filter(
      (item): item is File =>
        item instanceof File && item.size > 0
    );

  if (
    !(idFile instanceof File) ||
    !(cvFile instanceof File) ||
    !idFile.size ||
    !cvFile.size ||
    certificates.length < 1 ||
    certificates.length > 2
  ) {
    registrationError(
      "Upload your ID, CV and one or two certificates."
    );
  }

  const email = data.email.toLowerCase();

  const existing = await db.user.findUnique({
    where: { email },
    select: { id: true },
  });

  if (existing) {
    registrationError(
      "An account with that email already exists."
    );
  }

  const saved: (
    StoredDocument & { type: DocumentType }
  )[] = [];

  try {
    saved.push({
      ...await storage.save(idFile),
      type: "ID",
    });

    saved.push({
      ...await storage.save(cvFile, true),
      type: "CV",
    });

    for (const certificate of certificates) {
      saved.push({
        ...await storage.save(certificate),
        type: "CERTIFICATE",
      });
    }

    const passwordHash = await bcrypt.hash(
      normalizePassword(data.password),
      12
    );

    // Nested creation is atomic in PostgreSQL.
    await db.user.create({
      data: {
        name: data.name,
        email,
        phone: data.phone,
        passwordHash,
        role: "TUTOR",

        tutor: {
          create: {
            bio: data.bio,
            subjects: data.subjects,
            area: data.area,

            hourlyRate: new Prisma.Decimal(
              data.hourlyRate
            ),

            education: {
              create: data.education,
            },

            documents: {
              create: saved,
            },
          },
        },
      },
    });

  } catch (error) {
    // Remove uploaded files if database creation fails.
    await Promise.allSettled(
      saved.map((doc) =>
        storage.remove(doc.filePath)
      )
    );

    if (error instanceof DocumentValidationError) {
      registrationError(error.message);
    }

    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      registrationError(
        "An account with that email already exists."
      );
    }

    console.error("Tutor registration failed.");

    registrationError(
      "Registration failed. Please try again."
    );
  }

  redirect("/login?registered=1");
}
