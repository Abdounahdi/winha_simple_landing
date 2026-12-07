// Server-side only: checks admin credentials and reads the session cookie.
// Never import this from a client component.
//
// TODO(supabase): replace checkCredentials with supabase.auth.signInWithPassword.

import { cookies } from "next/headers";
import { SESSION_COOKIE, verifySession, type AdminSession } from "./session";

// Demo account until Supabase Auth is wired in.
const DEMO_ADMIN = {
  id: "admin-1",
  name: "Winha Admin",
  email: process.env.ADMIN_EMAIL ?? "winha@gmail.com",
  password: process.env.ADMIN_PASSWORD ?? "winha",
};

async function digest(value: string): Promise<Uint8Array> {
  return new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value)));
}

// Compare fixed-length hashes byte by byte so timing doesn't leak how much matched.
async function safeEqual(a: string, b: string): Promise<boolean> {
  const [x, y] = await Promise.all([digest(a), digest(b)]);
  let diff = 0;
  for (let i = 0; i < x.length; i++) diff |= x[i] ^ y[i];
  return diff === 0;
}

export async function checkCredentials(email: string, password: string) {
  const emailOk = await safeEqual(email.trim().toLowerCase(), DEMO_ADMIN.email.toLowerCase());
  const passOk = await safeEqual(password, DEMO_ADMIN.password);
  return emailOk && passOk ? { sub: DEMO_ADMIN.id, email: DEMO_ADMIN.email, name: DEMO_ADMIN.name } : null;
}

export async function getSession(): Promise<AdminSession | null> {
  const store = await cookies();
  return verifySession(store.get(SESSION_COOKIE)?.value);
}
