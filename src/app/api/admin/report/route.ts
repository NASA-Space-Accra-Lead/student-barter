import { NextRequest, NextResponse } from "next/server";
import { getSession, requireAdmin } from "@/lib/auth";
import { buildAdminReport, reportToCsv } from "@/lib/admin";

export const dynamic = "force-dynamic";

/**
 * Administrator report export.
 *
 *   GET /api/admin/report?range=30&format=json   (default)
 *   GET /api/admin/report?range=30&format=csv    downloads a .csv file
 */
export async function GET(req: NextRequest) {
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

  const range = req.nextUrl.searchParams.get("range") ?? "30";
  const format = req.nextUrl.searchParams.get("format") ?? "json";
  const report = await buildAdminReport(range);

  if (format === "csv") {
    const csv = reportToCsv(report);
    const stamp = report.generatedAt.slice(0, 10);
    return new NextResponse(csv, {
      status: 200,
      headers: {
        "content-type": "text/csv; charset=utf-8",
        "content-disposition": `attachment; filename="barter-hall-admin-report-${stamp}.csv"`,
        "cache-control": "no-store",
      },
    });
  }

  if (format !== "json") {
    return NextResponse.json(
      { error: `Unknown format "${format}". Use json or csv.` },
      { status: 400 },
    );
  }

  return NextResponse.json({ report });
}
