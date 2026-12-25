"use server";

import { signIn, signOut } from "@/auth";
import { AuthError, CredentialsSignin } from "next-auth";
import { redirect } from "next/navigation";

export async function login(formData: FormData) {
  try {
    await signIn("credentials", {
      email: formData.get("email"),
      password: formData.get("password"),
      redirectTo: "/dashboard",
    });
  } catch (error) {
    if (error instanceof AuthError) {
      if (error instanceof CredentialsSignin && error.code === "account_locked") {
        redirect("/login?loginError=locked");
      }
      redirect("/login?loginError=invalid");
    }

    throw error;
  }
}

export async function logout() {
  await signOut({
    redirectTo: "/login",
  });
}

export async function timeoutLogout() {
  await signOut({
    redirectTo: "/login?reason=timeout",
  });
}
