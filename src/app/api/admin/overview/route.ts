import { NextRequest, NextResponse } from "next/server";
import { getSession, requireAdmin } from "@/lib/auth";
import { getAdminOverview } from "@/lib/admin";

export const dynamic = "force-dynamic";

/**
 * Administrator overview: KPI totals, period-over-period deltas, time
 * series, campus / category breakdowns, and the monitoring tables
 * (people, listings, swaps) rendered by /admin.
 *
 * `?range=` accepts 7 | 30 | 90 | all (any 1–365 day count also works).
 */
export async function GET(req: NextRequest) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  }
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json(
      {
        error:
          "This account is not on the administrator allowlist (ADMIN_EMAILS).",
      },
      { status: 403 },
    );
  }

  const range = req.nextUrl.searchParams.get("range");
  const overview = await getAdminOverview(range);
  return NextResponse.json({ overview, admin: { name: admin.name, email: admin.email } });
}
