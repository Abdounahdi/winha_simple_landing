"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { checkCredentials } from "@/lib/admin/auth";
import { SESSION_COOKIE, SESSION_TTL, safeNext, signSession } from "@/lib/admin/session";

export type LoginState = { error: "invalid" | "config" | null; email: string; attempt: number };

export async function login(prev: LoginState, form: FormData): Promise<LoginState> {
  const email = String(form.get("email") ?? "").slice(0, 200);
  const password = String(form.get("password") ?? "").slice(0, 200);
  const next = safeNext(form.get("next"));

  // A short, constant pause: slows down password guessing and lets the button state read.
  await new Promise((r) => setTimeout(r, 600));

  const user = await checkCredentials(email, password);
  if (!user) return { error: "invalid", email, attempt: prev.attempt + 1 };

  const token = await signSession(user);
  if (!token) return { error: "config", email, attempt: prev.attempt + 1 };

  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/admin",
    maxAge: SESSION_TTL,
  });
  redirect(next);
}

export async function logout() {
  (await cookies()).set(SESSION_COOKIE, "", { path: "/admin", maxAge: 0 });
  redirect("/admin/login");
}
