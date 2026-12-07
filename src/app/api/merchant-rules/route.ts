import { NextResponse, type NextRequest } from "next/server";
import { isAuthorizedApiRequest } from "@/lib/auth";
import { deleteMerchantRule, getMerchantRules } from "@/lib/db";

export async function GET(req: NextRequest) {
  if (!isAuthorizedApiRequest(req)) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  try {
    const rules = await getMerchantRules();
    return NextResponse.json({ rules });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Gagal memuat aturan merchant.";
    return NextResponse.json({ message }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  if (!isAuthorizedApiRequest(req)) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  try {
    const id = req.nextUrl.searchParams.get("id")?.trim();
    if (!id) {
      return NextResponse.json(
        { message: "ID rule wajib diisi." },
        { status: 400 }
      );
    }

    const deleted = await deleteMerchantRule(id);
    if (!deleted) {
      return NextResponse.json(
        { message: "Aturan merchant tidak ditemukan." },
        { status: 404 }
      );
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Gagal menghapus aturan merchant.";
    return NextResponse.json({ message }, { status: 500 });
  }
}
