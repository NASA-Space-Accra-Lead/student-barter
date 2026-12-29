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
  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;

  const str = (v: unknown, max: number) =>
    typeof v === "string" ? v.slice(0, max) : undefined;

  // Location: opt-in coordinates, or a null pair to delete them. Values are
  // validated here and rounded to a ~1 km grid in updateProfile before
  // storage; clients only ever receive distance *bands*, never coordinates.
  let lat: number | null | undefined;
  let lng: number | null | undefined;
  if (body.lat !== undefined || body.lng !== undefined) {
    if (body.lat === null || body.lng === null) {
      lat = null;
      lng = null;
    } else {
      const la = Number(body.lat);
      const lo = Number(body.lng);
      if (
        !Number.isFinite(la) ||
        !Number.isFinite(lo) ||
        la < -90 ||
        la > 90 ||
        lo < -180 ||
        lo > 180
      ) {
        return NextResponse.json(
          { error: "Those location coordinates are out of range." },
          { status: 400 },
        );
      }
      lat = la;
      lng = lo;
    }
  }

  const updated = await updateProfile(session.id, {
    name: str(body.name, 60),
    bio: str(body.bio, 240),
    university: str(body.university, 80),
    level: str(body.level, 80),
    nickname:
      typeof body.nickname === "string"
        ? body.nickname.slice(0, 40)
        : body.nickname === null
          ? null
          : undefined,
    anonymous: typeof body.anonymous === "boolean" ? body.anonymous : undefined,
    hall:
      typeof body.hall === "string"
        ? body.hall.slice(0, 60)
        : body.hall === null
          ? null
          : undefined,
    lat,
    lng,
  });
  const { passwordHash: _ph, ...safe } = updated ?? {};
  return NextResponse.json({ user: safe });
}
