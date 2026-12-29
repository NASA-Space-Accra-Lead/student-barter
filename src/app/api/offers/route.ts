import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { createOffer, listOffers, updateOffer } from "@/lib/store";
import { ContactSharingBlockedError } from "@/lib/contact-guard";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  return NextResponse.json({ offers: await listOffers(session.id) });
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  const body = await req.json().catch(() => ({}) as Record<string, string>);
  if (!body.offerItemId || !body.wantItemId) {
    return NextResponse.json({ error: "Pick what you give and what you get." }, { status: 400 });
  }
  try {
    const offer = await createOffer(
      session.id,
      body.offerItemId,
      body.wantItemId,
      body.note ?? "",
    );
    return NextResponse.json({ offer });
  } catch (e) {
    if (e instanceof ContactSharingBlockedError) {
      return NextResponse.json({ error: e.message }, { status: 400 });
    }
    return NextResponse.json({ error: "That swap could not be proposed." }, { status: 400 });
  }
}

export async function PATCH(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  const body = await req.json().catch(() => ({}) as Record<string, string>);
  const action = body.action as "accept" | "decline" | "complete";
  if (!["accept", "decline", "complete"].includes(action)) {
    return NextResponse.json({ error: "Unknown action." }, { status: 400 });
  }
  const updated = await updateOffer(String(body.id ?? ""), session.id, action);
  if (!updated) return NextResponse.json({ error: "Offer not found." }, { status: 404 });
  return NextResponse.json({ offer: updated });
}
