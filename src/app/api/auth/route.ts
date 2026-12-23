import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import {
  clearSession,
  getSession,
  hashPassword,
  setSession,
  verifyPassword,
} from "@/lib/auth";
import { getSupabaseServer, supabaseConfigured } from "@/lib/supabase";
import { CAMPUSES } from "@/lib/match";

export const dynamic = "force-dynamic";

async function ensureLocalProfile(opts: {
  supabaseId?: string;
  email: string;
  name?: string | null;
  university?: string | null;
  level?: string | null;
  passwordHash?: string;
  verified?: boolean;
  wantCategory?: string | null;
}) {
  if (opts.supabaseId) {
    const [bySb] = await db
      .select()
      .from(users)
      .where(eq(users.supabaseId, opts.supabaseId))
      .limit(1);
    if (bySb) return bySb;
  }
  const [byEmail] = await db.select().from(users).where(eq(users.email, opts.email)).limit(1);
  if (byEmail) {
    if (opts.supabaseId && !byEmail.supabaseId) {
      const [updated] = await db
        .update(users)
        .set({ supabaseId: opts.supabaseId, verified: opts.verified ?? byEmail.verified })
        .where(eq(users.id, byEmail.id))
        .returning();
      return updated!;
    }
    return byEmail;
  }
  const [created] = await db
    .insert(users)
    .values({
      supabaseId: opts.supabaseId ?? null,
      email: opts.email,
      name: opts.name || opts.email.split("@")[0],
      university: opts.university || CAMPUSES[0],
      level: opts.level || null,
      passwordHash: opts.passwordHash ?? null,
      verified: opts.verified ?? false,
      wantCategory: opts.wantCategory ?? null,
      rating: 430,
      vouches: opts.verified ? 3 : 0,
    })
    .returning();
  return created!;
}

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ user: null });
  const { passwordHash: _ph, ...safe } = session;
  return NextResponse.json({ user: safe, supabase: supabaseConfigured });
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}) as Record<string, unknown>);
  const action = String(body.action ?? "");

  /* ------------------------------------------------------------ sign out */
  if (action === "signout") {
    await clearSession();
    const sb = getSupabaseServer();
    if (sb) await sb.auth.signOut().catch(() => undefined);
    return NextResponse.json({ ok: true });
  }

  /* ------------------------------------------------------- guest entry */
  if (action === "guest") {
    const { ensureSeed } = await import("@/lib/store");
    await ensureSeed();
    const { eq } = await import("drizzle-orm");
    const [guest] = await db
      .select()
      .from(users)
      .where(eq(users.email, "ama.serwaa@st.knust.edu.gh"))
      .limit(1);
    if (!guest) return NextResponse.json({ error: "Guest account unavailable." }, { status: 500 });
    await setSession({ uid: guest.id });
    const { passwordHash: _gh, ...safe } = guest;
    return NextResponse.json({ user: safe, guest: true });
  }

  const email = String(body.email ?? "").trim().toLowerCase();
  const password = String(body.password ?? "");
  if (!email.includes("@") || password.length < 6) {
    return NextResponse.json(
      { error: "Enter a valid school email and a password of at least 6 characters." },
      { status: 400 },
    );
  }

  const name = String(body.name ?? "").trim();
  const university = String(body.university ?? "").trim() || CAMPUSES[0];
  const level = String(body.level ?? "").trim() || null;

  /* -------------------------------------------------------------- sign up */
  if (action === "signup") {
    if (name.length < 2) {
      return NextResponse.json({ error: "Tell us your name so partners know who to meet." }, { status: 400 });
    }
        const [taken] = await db.select().from(users).where(eq(users.email, email)).limit(1);
    if (taken) {
      return NextResponse.json(
        { error: "An account with this email already exists. Please sign in." },
        { status: 409 },
      );
    }
    const sb = getSupabaseServer();
    let sbToken: string | null = null;
    let sbId: string | undefined;

    if (sb) {
      const { data, error } = await sb.auth.signUp({
        email,
        password,
        options: { data: { name, university, level } },
      });
      if (!error && data.session) {
        sbToken = data.session.access_token;
        sbId = data.user?.id;
      }
    }

    const profile = await ensureLocalProfile({
      supabaseId: sbId,
      email,
      name,
      university,
      level,
      passwordHash: hashPassword(password),
      verified: Boolean(sbToken),
      wantCategory: String(body.want ?? "").trim() || null,
    });

    await setSession(sbToken ? { sb: sbToken } : { uid: profile.id });
    const { passwordHash: _ph, ...safe } = profile;
    return NextResponse.json({
      user: safe,
      notice: sb && !sbToken ? "Supabase e-mail confirmation is pending — a local session was issued so you can continue." : undefined,
    });
  }

  /* -------------------------------------------------------------- sign in */
  if (action === "signin") {
    const sb = getSupabaseServer();
    let sbToken: string | null = null;
    let sbId: string | undefined;
    let sbEmail: string | undefined;

    if (sb) {
      const { data, error } = await sb.auth.signInWithPassword({ email, password });
      if (!error && data.session) {
        sbToken = data.session.access_token;
        sbId = data.user.id;
        sbEmail = data.user.email;
      }
    }

    const [existing] = await db.select().from(users).where(eq(users.email, email)).limit(1);

    if (!sbToken) {
      if (!existing || !verifyPassword(password, existing.passwordHash)) {
        return NextResponse.json(
          { error: "Those credentials do not match an account on this board." },
          { status: 401 },
        );
      }
      await setSession({ uid: existing.id });
      const { passwordHash: _ph, ...safe } = existing;
      return NextResponse.json({ user: safe });
    }

    const profile = await ensureLocalProfile({
      supabaseId: sbId,
      email: sbEmail ?? email,
      name: existing?.name,
      university: existing?.university,
      level: existing?.level,
      verified: true,
    });
    await setSession({ sb: sbToken });
    const { passwordHash: _ph, ...safe } = profile;
    return NextResponse.json({ user: safe });
  }

  return NextResponse.json({ error: "Unknown action." }, { status: 400 });
}
