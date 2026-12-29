import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { listMessages, sendMessage, typingNames } from "@/lib/store";
import { ContactSharingBlockedError } from "@/lib/contact-guard";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  const offerId = req.nextUrl.searchParams.get("offerId");
  if (!offerId) return NextResponse.json({ messages: [], typing: [] });
  const [messages, typing] = await Promise.all([
    listMessages(offerId, session.id),
    typingNames(offerId, session.id),
  ]);
  return NextResponse.json({ messages, typing });
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  const body = await req.json().catch(() => ({}) as Record<string, string>);
  const text = (body.body ?? "").trim();
  if (!body.offerId || !text) {
    return NextResponse.json({ error: "Write a message first." }, { status: 400 });
  }
  let created: Awaited<ReturnType<typeof sendMessage>>;
  try {
    created = await sendMessage(String(body.offerId), session.id, text);
  } catch (e) {
    if (e instanceof ContactSharingBlockedError) {
      return NextResponse.json({ error: e.message }, { status: 400 });
    }
    throw e;
  }
  if (!created) return NextResponse.json({ error: "Not allowed." }, { status: 403 });
  return NextResponse.json({ message: created });
}
