import { NextResponse, type NextRequest } from "next/server";
import { isAuthorizedCronRequest } from "@/lib/auth";
import { syncMandiriEmails } from "@/lib/imap-sync";

export const maxDuration = 30;

async function handleSync(req: NextRequest) {
  if (!isAuthorizedCronRequest(req)) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  try {
    const daysRaw = req.nextUrl.searchParams.get("days");
    const daysParam = daysRaw !== null ? Number(daysRaw) : undefined;
    const explicitDaysBack =
      daysParam !== undefined &&
      Number.isFinite(daysParam) &&
      daysParam > 0 &&
      daysParam <= 365
        ? daysParam
        : undefined;

    const result = await syncMandiriEmails(explicitDaysBack);
    return NextResponse.json(result, { status: 200 });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Gagal melakukan sync email Mandiri.";
    return NextResponse.json(
      {
        ok: false,
        configured: true,
        scanned: 0,
        parsed: 0,
        inserted: 0,
        skippedFailed: 0,
        skippedDuplicate: 0,
        skippedUnrecognized: 0,
        lastSyncedAt: null,
        message,
      },
      { status: 500 }
    );
  }
}

export async function GET(req: NextRequest) {
  return handleSync(req);
}

export async function POST(req: NextRequest) {
  return handleSync(req);
}
