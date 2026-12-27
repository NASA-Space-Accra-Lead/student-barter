import { NextRequest, NextResponse } from "next/server";
import { getSession, requireAdmin } from "@/lib/auth";
import { removeItem, setVerified } from "@/lib/admin";

export const dynamic = "force-dynamic";

/**
 * Administrator moderation actions used by the /admin monitoring tables.
 *
 *   POST { action: "verify-user",   userId, verified: boolean }
 *   POST { action: "remove-item",   itemId }
 */
export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  }
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json(
      { error: "This account is not on the administrator allowlist (ADMIN_EMAILS)." },
      { status: 403 },
    );
  }

  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const action = String(body.action ?? "");

  if (action === "verify-user") {
    const userId = String(body.userId ?? "");
    if (!userId) {
      return NextResponse.json({ error: "userId is required." }, { status: 400 });
    }
    const verified = Boolean(body.verified);
    const updated = await setVerified(userId, verified);
    if (!updated) {
      return NextResponse.json({ error: "Student not found." }, { status: 404 });
    }
    const { passwordHash: _ph, ...safe } = updated;
    return NextResponse.json({ ok: true, user: safe });
  }

  if (action === "remove-item") {
    const itemId = String(body.itemId ?? "");
    if (!itemId) {
      return NextResponse.json({ error: "itemId is required." }, { status: 400 });
    }
    await removeItem(itemId);
    return NextResponse.json({ ok: true, itemId });
  }

  return NextResponse.json(
    { error: 'Unknown action. Use "verify-user" or "remove-item".' },
    { status: 400 },
  );
}
