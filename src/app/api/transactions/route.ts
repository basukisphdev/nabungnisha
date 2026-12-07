import { NextResponse, type NextRequest } from "next/server";
import { isAuthorizedApiRequest } from "@/lib/auth";
import { getSettings, insertTransaction, listTransactions } from "@/lib/db";
import { getActivePeriodMonthKey, getPeriodBounds } from "@/lib/period";
import type {
  PeriodMode,
  TransactionSubType,
  TransactionType,
} from "@/lib/types";

export async function GET(req: NextRequest) {
  if (!isAuthorizedApiRequest(req)) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  try {
    const monthParam = req.nextUrl.searchParams.get("month") ?? undefined;
    const modeParam = req.nextUrl.searchParams.get("mode");
    const typeParam = req.nextUrl.searchParams.get("type") ?? "all";
    const search = req.nextUrl.searchParams.get("search") ?? undefined;

    const settings = await getSettings();
    const periodMode: PeriodMode =
      modeParam === "calendar" || modeParam === "payday"
        ? modeParam
        : settings.period_mode;

    const resolvedMonth =
      monthParam && /^\d{4}-\d{2}$/.test(monthParam)
        ? monthParam
        : getActivePeriodMonthKey(periodMode, settings.payday_day);

    const bounds = getPeriodBounds(
      resolvedMonth,
      periodMode,
      settings.payday_day
    );

    const transactions = await listTransactions({
      startIso: bounds.startIso,
      endIso: bounds.endIso,
      type:
        typeParam === "income" ||
        typeParam === "expense" ||
        typeParam === "saving"
          ? typeParam
          : "all",
      search,
    });

    return NextResponse.json({
      transactions,
      month: resolvedMonth,
      periodMode,
      periodLabel: bounds.label,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Gagal memuat transaksi.";
    return NextResponse.json({ message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  if (!isAuthorizedApiRequest(req)) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await req.json()) as {
      occurred_at?: string;
      type?: TransactionType;
      sub_type?: TransactionSubType;
      amount?: number;
      fee?: number;
      counterparty?: string;
      bank_info?: string;
      category?: string;
      note?: string;
    };

    const amount = Number(body.amount ?? 0);
    if (!Number.isFinite(amount) || amount <= 0) {
      return NextResponse.json(
        { message: "Nominal harus lebih dari 0." },
        { status: 400 }
      );
    }

    const type: TransactionType =
      body.type === "income" || body.type === "saving" ? body.type : "expense";

    const subType: TransactionSubType =
      body.sub_type ?? (type === "income" ? "salary" : "manual");

    const counterparty =
      body.counterparty?.trim() ||
      (type === "income"
        ? "Gaji Bulanan"
        : type === "saving"
          ? "Tabungan Nikah"
          : "Pengeluaran Tunai");

    const category =
      body.category?.trim() ||
      (type === "income"
        ? "Gaji"
        : type === "saving"
          ? "Tabungan Nikah"
          : "Lainnya");

    const tx = await insertTransaction({
      occurred_at: body.occurred_at || new Date().toISOString(),
      type,
      sub_type: subType,
      amount,
      fee: Number(body.fee ?? 0),
      counterparty,
      bank_info: body.bank_info ?? "",
      category,
      note: body.note ?? "",
      reference_no: null,
      source: "manual",
    });

    return NextResponse.json({ transaction: tx }, { status: 201 });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Gagal menambah transaksi.";
    return NextResponse.json({ message }, { status: 500 });
  }
}
