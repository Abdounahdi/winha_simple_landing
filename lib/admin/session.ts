// Admin session: a signed JWT (HS256) kept in an httpOnly cookie.
// Uses Web Crypto only, so it runs in the proxy and in server code alike.
//
// TODO(supabase): when Supabase Auth arrives, verify its session here instead
// and keep the rest of the admin untouched.

export const SESSION_COOKIE = "winha_admin";
export const SESSION_TTL = 60 * 60 * 8; // 8 hours, in seconds

export type AdminSession = { sub: string; email: string; name: string; iat: number; exp: number };

const enc = new TextEncoder();
const DEV_SECRET = "dev-only-winha-admin-secret-change-me";

function secret(): string | null {
  const s = process.env.ADMIN_SESSION_SECRET;
  if (s && s.length >= 32) return s;
  // Never sign real sessions with a known key: in production a missing secret means nobody can log in.
  return process.env.NODE_ENV === "production" ? null : DEV_SECRET;
}

function b64url(bytes: Uint8Array): string {
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromB64url(s: string): Uint8Array<ArrayBuffer> {
  const b64 = s.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(s.length / 4) * 4, "=");
  return Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
}

async function hmacKey(key: string) {
  return crypto.subtle.importKey("raw", enc.encode(key), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);
}

export function hasSessionSecret(): boolean {
  return secret() !== null;
}

export async function signSession(user: { sub: string; email: string; name: string }): Promise<string | null> {
  const key = secret();
  if (!key) return null;
  const now = Math.floor(Date.now() / 1000);
  const header = b64url(enc.encode(JSON.stringify({ alg: "HS256", typ: "JWT" })));
  const payload = b64url(enc.encode(JSON.stringify({ ...user, iat: now, exp: now + SESSION_TTL })));
  const sig = await crypto.subtle.sign("HMAC", await hmacKey(key), enc.encode(`${header}.${payload}`));
  return `${header}.${payload}.${b64url(new Uint8Array(sig))}`;
}

export async function verifySession(token: string | undefined): Promise<AdminSession | null> {
  const key = secret();
  if (!key || !token) return null;
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const [header, payload, sig] = parts;
  try {
    const ok = await crypto.subtle.verify("HMAC", await hmacKey(key), fromB64url(sig), enc.encode(`${header}.${payload}`));
    if (!ok) return null;
    const head = JSON.parse(new TextDecoder().decode(fromB64url(header)));
    if (head.alg !== "HS256") return null;
    const data = JSON.parse(new TextDecoder().decode(fromB64url(payload))) as AdminSession;
    if (typeof data.exp !== "number" || data.exp <= Math.floor(Date.now() / 1000)) return null;
    return data;
  } catch {
    return null;
  }
}

/** Only allow redirects back into the admin, never to another site. */
export function safeNext(value: unknown): string {
  const v = typeof value === "string" ? value : "";
  return v.startsWith("/admin") && !v.startsWith("//") && !v.startsWith("/admin/login") ? v : "/admin";
}
