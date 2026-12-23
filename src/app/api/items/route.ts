import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { createItem, deleteItem, getBoard, type BoardFilters } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  const sp = req.nextUrl.searchParams;
  const filters: BoardFilters = {
    campus: sp.get("campus") || undefined,
    category: sp.get("category") || undefined,
    q: sp.get("q") || undefined,
  };
  const board = await getBoard(session.id, filters);
  return NextResponse.json({ ...board, me: { id: session.id, name: session.name } });
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  const body = await req.json().catch(() => ({}) as Record<string, string>);
  const title = (body.title ?? "").trim();
  const want = (body.want ?? "").trim();
  if (title.length < 2 || want.length < 2) {
    return NextResponse.json(
      { error: "Give the item a name and say clearly what you want in return." },
      { status: 400 },
    );
  }
  const item = await createItem(session.id, {
    title: title.slice(0, 80),
    detail: (body.detail ?? "").trim().slice(0, 200) || null,
    quantity: (body.quantity ?? "1").trim().slice(0, 30),
    category: body.category || "Household",
    condition: body.condition || "Gently used",
    campus: body.campus || session.university,
    glyph: body.glyph || "box",
    want: want.slice(0, 80),
    wantCategory: body.wantCategory || "Foodstuff",
  });
  return NextResponse.json({ item });
}

export async function DELETE(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  const id = req.nextUrl.searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Missing id." }, { status: 400 });
  await deleteItem(id, session.id);
  return NextResponse.json({ ok: true });
}
