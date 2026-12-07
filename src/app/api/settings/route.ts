import { NextResponse, type NextRequest } from "next/server";
import { isAuthorizedApiRequest, isPinEnabled } from "@/lib/auth";
import {
  getMerchantRules,
  getSettings,
  getStorageMode,
  updateSettings,
} from "@/lib/db";
import { isImapConfigured } from "@/lib/imap-sync";
import type { PeriodMode, WeddingMilestone } from "@/lib/types";

export async function GET(req: NextRequest) {
  if (!isAuthorizedApiRequest(req)) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  try {
    const [settings, merchantRules] = await Promise.all([
      getSettings(),
      getMerchantRules(),
    ]);
    return NextResponse.json({
      settings,
      merchantRules,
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
      auto_saving_enabled?: boolean;
      period_mode?: PeriodMode;
      category_budgets?: Record<string, number>;
      wedding_milestones?: WeddingMilestone[];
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
    if (typeof body.auto_saving_enabled === "boolean") {
      patch.auto_saving_enabled = body.auto_saving_enabled;
    }
    if (body.period_mode === "calendar" || body.period_mode === "payday") {
      patch.period_mode = body.period_mode;
    }
    if (body.category_budgets && typeof body.category_budgets === "object") {
      const cleaned: Record<string, number> = {};
      for (const [k, v] of Object.entries(body.category_budgets)) {
        const num = Math.max(0, Math.round(Number(v ?? 0)));
        if (k.trim() && Number.isFinite(num) && num > 0) {
          cleaned[k.trim()] = num;
        }
      }
      patch.category_budgets = cleaned;
    }
    if (Array.isArray(body.wedding_milestones)) {
      patch.wedding_milestones = body.wedding_milestones
        .map((m, idx) => ({
          id: String(m.id ?? `pos-${idx + 1}`).trim() || `pos-${idx + 1}`,
          name: String(m.name ?? "").trim(),
          target: Math.max(0, Math.round(Number(m.target ?? 0))),
        }))
        .filter((m) => m.name.length > 0);
    }

    const updated = await updateSettings(patch);
    return NextResponse.json({ settings: updated });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Gagal menyimpan pengaturan.";
    return NextResponse.json({ message }, { status: 500 });
  }
}
