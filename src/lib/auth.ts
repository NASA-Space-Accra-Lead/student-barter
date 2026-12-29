import { cookies } from "next/headers";
import { createHmac, timingSafeEqual } from "crypto";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users, type User } from "@/db/schema";
import { supabaseUserFromToken } from "@/lib/supabase";
import { isAdminUser } from "@/lib/admin-access";
import { makeHandle } from "@/lib/privacy";

export { hashPassword, verifyPassword } from "@/lib/password";

const SECRET = process.env.SESSION_SECRET || process.env.DATABASE_URL || "barter-hall-dev-secret";
export const SESSION_COOKIE = "barter_session";

/* --------------------------------------------------------------- session tokens */

type TokenPayload = { uid?: string; sb?: string };

function sign(payload: string): string {
  return createHmac("sha256", SECRET).update(payload).digest("base64url");
}

export function encodeSession(payload: TokenPayload): string {
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  return `${body}.${sign(body)}`;
}

function decodeSession(token: string | undefined): TokenPayload | null {
  if (!token) return null;
  const [body, sig] = token.split(".");
  if (!body || !sig) return null;
  const expected = sign(body);
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    return JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as TokenPayload;
  } catch {
    return null;
  }
}

export async function setSession(payload: TokenPayload) {
  const jar = await cookies();
  jar.set(SESSION_COOKIE, encodeSession(payload), {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
}

export async function clearSession() {
  const jar = await cookies();
  jar.delete(SESSION_COOKIE);
}

export async function readToken(): Promise<TokenPayload | null> {
  const jar = await cookies();
  return decodeSession(jar.get(SESSION_COOKIE)?.value);
}

/**
 * Resolve the signed-in student. Works for local credentials and for
 * Supabase-managed accounts, keeping one canonical profile row either way.
 */
export async function getSession(): Promise<User | null> {
  const payload = await readToken();
  if (!payload) return null;

  if (payload.sb) {
    const sbUser = await supabaseUserFromToken(payload.sb);
    if (!sbUser) return null;
    const [existing] = await db.select().from(users).where(eq(users.supabaseId, sbUser.id)).limit(1);
    if (existing) return existing;
    const meta = (sbUser.user_metadata ?? {}) as Record<string, string>;
    const [created] = await db
      .insert(users)
      .values({
        supabaseId: sbUser.id,
        email: sbUser.email,
        name: meta.name || sbUser.email.split("@")[0],
        university: meta.university || "UG · Legon",
        level: meta.level || null,
        nickname: makeHandle(),
        verified: true,
        rating: 450,
        vouches: 3,
      })
      .returning();
    return created ?? null;
  }

  if (payload.uid) {
    const [row] = await db.select().from(users).where(eq(users.id, payload.uid)).limit(1);
    return row ?? null;
  }
  return null;
}

/** Route-handler guard: returns the session user or a 401-style null. */
export async function requireSession(): Promise<User | null> {
  return getSession();
}

/** Route-handler guard for the back office: session must be an admin. */
export async function requireAdmin(): Promise<User | null> {
  const user = await getSession();
  return user && isAdminUser(user) ? user : null;
}
