import { NextResponse, type NextRequest } from "next/server";
import { isAuthorizedApiRequest } from "@/lib/auth";
import { buildDashboardSummary } from "@/lib/dashboard";

export async function GET(req: NextRequest) {
  if (!isAuthorizedApiRequest(req)) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  try {
    const month = req.nextUrl.searchParams.get("month") ?? undefined;
    const summary = await buildDashboardSummary(month);
    return NextResponse.json(summary);
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Gagal memuat dashboard.";
    return NextResponse.json({ message }, { status: 500 });
  }
}
