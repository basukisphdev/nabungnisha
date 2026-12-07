import { NextResponse, type NextRequest } from "next/server";
import { isAuthorizedCronRequest } from "@/lib/auth";
import { syncMandiriEmails } from "@/lib/imap-sync";

async function handleSync(req: NextRequest) {
  if (!isAuthorizedCronRequest(req)) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  const daysParam = Number(req.nextUrl.searchParams.get("days") ?? "60");
  const daysBack =
    Number.isFinite(daysParam) && daysParam > 0 && daysParam <= 365
      ? daysParam
      : 60;

  const result = await syncMandiriEmails(daysBack);
  return NextResponse.json(result, { status: 200 });
}

export async function GET(req: NextRequest) {
  return handleSync(req);
}

export async function POST(req: NextRequest) {
  return handleSync(req);
}
