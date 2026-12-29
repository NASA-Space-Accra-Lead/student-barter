import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { setTyping } from "@/lib/store";

export const dynamic = "force-dynamic";

/**
 * Typing heartbeat for a thread: POST { offerId, typing }.
 * Ephemeral presence only (see the typing registry in store.ts) —
 * nothing is stored in the database.
 */
export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  const body = await req.json().catch(() => ({}) as Record<string, unknown>);
  const offerId = typeof body.offerId === "string" ? body.offerId : "";
  if (!offerId) return NextResponse.json({ error: "Missing thread." }, { status: 400 });
  const ok = await setTyping(offerId, session.id, body.typing !== false);
  if (!ok) return NextResponse.json({ error: "Not allowed." }, { status: 403 });
  return NextResponse.json({ ok: true });
}
