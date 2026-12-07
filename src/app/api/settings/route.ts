import { NextResponse, type NextRequest } from "next/server";
import { isAuthorizedApiRequest, isPinEnabled } from "@/lib/auth";
import { getSettings, getStorageMode, updateSettings } from "@/lib/db";
import { isImapConfigured } from "@/lib/imap-sync";

export async function GET(req: NextRequest) {
  if (!isAuthorizedApiRequest(req)) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  try {
    const settings = await getSettings();
    return NextResponse.json({
      settings,
      storageMode: getStorageMode(),
      imapConfigured: isImapConfigured(),
      pinEnabled: isPinEnabled(),
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Gagal memuat pengaturan.";
    return NextResponse.json({ message }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  if (!isAuthorizedApiRequest(req)) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await req.json()) as {
      wedding_target?: number;
      monthly_saving_target?: number;
      default_salary?: number;
      payday_day?: number;
      saving_keywords?: string[] | string;
    };

    const patch: Record<string, unknown> = {};

    if (body.wedding_target !== undefined) {
      patch.wedding_target = Math.max(0, Math.round(Number(body.wedding_target)));
    }
    if (body.monthly_saving_target !== undefined) {
      patch.monthly_saving_target = Math.max(
        0,
        Math.round(Number(body.monthly_saving_target))
      );
    }
    if (body.default_salary !== undefined) {
      patch.default_salary = Math.max(0, Math.round(Number(body.default_salary)));
    }
    if (body.payday_day !== undefined) {
      patch.payday_day = Math.min(
        31,
        Math.max(1, Math.round(Number(body.payday_day)))
      );
    }
    if (body.saving_keywords !== undefined) {
      const list = Array.isArray(body.saving_keywords)
        ? body.saving_keywords
        : String(body.saving_keywords).split(",");
      patch.saving_keywords = list
        .map((k) => k.trim().toLowerCase())
        .filter((k) => k.length > 0);
    }

    const updated = await updateSettings(patch);
    return NextResponse.json({ settings: updated });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Gagal menyimpan pengaturan.";
    return NextResponse.json({ message }, { status: 500 });
  }
}
