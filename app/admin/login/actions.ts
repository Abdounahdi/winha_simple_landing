"use server";

import { redirect } from "next/navigation";
import { safeNext } from "@/lib/admin/auth";
import { createClient } from "@/lib/supabase/server";

export type LoginState = { error: "invalid" | "not_admin" | "config" | null; email: string; attempt: number };

export async function login(prev: LoginState, form: FormData): Promise<LoginState> {
  const email = String(form.get("email") ?? "").trim().slice(0, 200);
  const password = String(form.get("password") ?? "").slice(0, 200);
  const next = safeNext(form.get("next"));
  const fail = (error: LoginState["error"]) => ({ error, email, attempt: prev.attempt + 1 });

  let supabase;
  try {
    supabase = await createClient();
  } catch {
    return fail("config");
  }

  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error || !data.user) return fail("invalid");

  // Signed in, but only people on the admin list get into the backoffice.
  const { data: row } = await supabase.from("admins").select("user_id").eq("user_id", data.user.id).maybeSingle();
  if (!row) {
    await supabase.auth.signOut();
    return fail("not_admin");
  }

  redirect(next);
}

export async function logout() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/admin/login");
}
