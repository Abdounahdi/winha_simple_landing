// Server only: who is signed in to the backoffice, and are they an admin.

import { cache } from "react";
import { createClient } from "@/lib/supabase/server";

export type Admin = { id: string; email: string; name: string };

/** The signed-in admin, or null (not signed in, or signed in but not on the admin list). */
export const getAdmin = cache(async (): Promise<Admin | null> => {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  const user = data.user;
  if (!user) return null;

  // RLS only shows a user their own admins row, so this is "am I an admin?".
  const { data: row } = await supabase.from("admins").select("user_id").eq("user_id", user.id).maybeSingle();
  if (!row) return null;

  const email = user.email ?? "";
  const fromMeta = typeof user.user_metadata?.name === "string" ? user.user_metadata.name : "";
  const fromEmail = email.split("@")[0].replace(/[._-]+/g, " ");
  const name = (fromMeta || fromEmail).replace(/\b\w/g, (c: string) => c.toUpperCase());
  return { id: user.id, email, name };
});

/** For server actions: the admin's Supabase client, or an error. */
export async function requireAdmin() {
  const admin = await getAdmin();
  if (!admin) throw new Error("Not allowed");
  return createClient();
}

/** Only allow redirects back into the admin, never to another site. */
export function safeNext(value: unknown): string {
  const v = typeof value === "string" ? value : "";
  return v.startsWith("/admin") && !v.startsWith("//") && !v.startsWith("/admin/login") ? v : "/admin";
}
