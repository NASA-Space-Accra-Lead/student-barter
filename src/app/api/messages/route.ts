import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { listMessages, sendMessage } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  const offerId = req.nextUrl.searchParams.get("offerId");
  if (!offerId) return NextResponse.json({ messages: [] });
  return NextResponse.json({ messages: await listMessages(offerId, session.id) });
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  const body = await req.json().catch(() => ({}) as Record<string, string>);
  const text = (body.body ?? "").trim();
  if (!body.offerId || !text) {
    return NextResponse.json({ error: "Write a message first." }, { status: 400 });
  }
  const created = await sendMessage(String(body.offerId), session.id, text);
  if (!created) return NextResponse.json({ error: "Not allowed." }, { status: 403 });
  return NextResponse.json({ message: created });
}
