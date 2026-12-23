import { NextResponse, type NextRequest } from "next/server";
import { getSession } from "@/lib/auth";
import { getProfile, updateProfile } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  const profile = await getProfile(session.id);
  const { passwordHash: _ph, ...safe } = profile?.user ?? {};
  return NextResponse.json({ profile: { ...profile, user: safe } });
}

export async function PATCH(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  const body = await req.json().catch(() => ({}) as Record<string, string>);
  const updated = await updateProfile(session.id, {
    name: body.name?.slice(0, 60),
    bio: body.bio?.slice(0, 240),
    university: body.university,
    level: body.level,
  });
  const { passwordHash: _ph, ...safe } = updated ?? {};
  return NextResponse.json({ user: safe });
}
