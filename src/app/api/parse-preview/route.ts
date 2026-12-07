import { NextResponse, type NextRequest } from "next/server";
import { isAuthorizedApiRequest } from "@/lib/auth";
import {
  getMerchantRules,
  getSettings,
  insertTransactionsIgnoreDuplicates,
} from "@/lib/db";
import { parseMandiriEmail } from "@/lib/mandiri-parser";

export async function POST(req: NextRequest) {
  if (!isAuthorizedApiRequest(req)) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await req.json()) as {
      text?: string;
      save?: boolean;
    };

    const rawText = typeof body.text === "string" ? body.text.trim() : "";
    if (!rawText) {
      return NextResponse.json(
        { ok: false, message: "Teks email tidak boleh kosong." },
        { status: 400 }
      );
    }

    const [settings, merchantRules] = await Promise.all([
      getSettings(),
      getMerchantRules(),
    ]);

    const parsed = parseMandiriEmail(
      rawText,
      settings.saving_keywords,
      merchantRules,
      settings.auto_saving_enabled
    );

    if (!parsed.ok) {
      return NextResponse.json({
        ok: false,
        reason: parsed.reason,
        message: parsed.message,
      });
    }

    if (body.save) {
      const { inserted, skippedDuplicate } =
        await insertTransactionsIgnoreDuplicates([
          {
            ...parsed.data,
            source: "email_mandiri",
          },
        ]);

      return NextResponse.json({
        ok: true,
        saved: inserted > 0,
        duplicate: skippedDuplicate > 0,
        parsed: parsed.data,
        message:
          inserted > 0
            ? "Transaksi berhasil dibaca dan disimpan!"
            : "Transaksi valid, tapi No. Referensi ini sudah pernah tersimpan (anti-dobel).",
      });
    }

    return NextResponse.json({
      ok: true,
      saved: false,
      duplicate: false,
      parsed: parsed.data,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Gagal memproses teks email.";
    return NextResponse.json({ ok: false, message }, { status: 500 });
  }
}
