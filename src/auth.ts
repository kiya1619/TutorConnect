import NextAuth, { CredentialsSignin } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { db } from "@/lib/db";
import { normalizePassword } from "@/lib/password";

const loginSchema = z.object({
  email: z.string().trim().email().max(254),
  password: z.string().min(1),
});

class RejectedTutorSignin extends CredentialsSignin {
  code = "account_locked";
}

export const {
  handlers,
  auth,
  signIn,
  signOut,
} = NextAuth({
  secret: process.env.AUTH_SECRET,

  session: {
    strategy: "jwt",
    maxAge: 60 * 60 * 8,
  },

  pages: {
    signIn: "/login",
  },

  providers: [
    Credentials({
      credentials: {
        email: { type: "email" },
        password: { type: "password" },
      },

      async authorize(credentials, request) {
        const parsed = loginSchema.safeParse(credentials);

        if (!parsed.success) {
          return null;
        }

        const user = await db.user.findUnique({
          where: {
            email: parsed.data.email.toLowerCase(),
          },
          include: { tutor: { select: { status: true } } },
        });

        if (!user || user.status !== "ACTIVE") {
          return null;
        }

        const valid = await bcrypt.compare(
          normalizePassword(parsed.data.password),
          user.passwordHash
        );

        if (!valid) {
          return null;
        }

        if (user.role === "TUTOR" && user.tutor?.status === "REJECTED") {
          throw new RejectedTutorSignin();
        }

        const forwardedFor = request.headers.get("x-forwarded-for");
        const ipAddress = (
          request.headers.get("x-real-ip") ?? forwardedFor?.split(",")[0] ?? "unknown"
        ).trim().slice(0, 45) || "unknown";
        const userAgent = request.headers.get("user-agent")?.slice(0, 512) ?? null;

        try {
          await db.loginEvent.create({
            data: { userId: user.id, ipAddress, userAgent },
          });
        } catch (error) {
          // Login history is best-effort so a pending migration cannot block sign-in.
          console.error("Failed to save login history", error);
        }

        return {
          id: user.id,
          name: user.name,
          email: user.email,
        };
      },
    }),
  ],

  callbacks: {
    async session({ session, token }) {
      if (session.user && token.sub) {
        session.user.id = token.sub;
      }

      return session;
    },
  },
});
