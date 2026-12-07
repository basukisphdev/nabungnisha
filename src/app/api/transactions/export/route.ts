import { NextResponse, type NextRequest } from "next/server";
import { isAuthorizedApiRequest } from "@/lib/auth";
import { getSettings, listTransactions } from "@/lib/db";
import { formatJakartaDate, formatJakartaTime } from "@/lib/format";
import { getActivePeriodMonthKey, getPeriodBounds } from "@/lib/period";
import type { PeriodMode } from "@/lib/types";

function escapeCsvCell(value: string | number | null | undefined): string {
  const str = String(value ?? "");
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export async function GET(req: NextRequest) {
  if (!isAuthorizedApiRequest(req)) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  try {
    const monthParam = req.nextUrl.searchParams.get("month") ?? undefined;
    const modeParam = req.nextUrl.searchParams.get("mode");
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
    });

    const header = [
      "Tanggal",
      "Jam WIB",
      "Jenis",
      "Metode",
      "Tujuan / Merchant",
      "Rekening / Info",
      "Kategori",
      "Nominal Pokok",
      "Biaya Admin",
      "Total",
      "No. Referensi",
      "Catatan",
      "Sumber",
    ];

    const rows = transactions.map((tx) => [
      formatJakartaDate(tx.occurred_at),
      formatJakartaTime(tx.occurred_at),
      tx.type === "income"
        ? "Pemasukan"
        : tx.type === "saving"
          ? "Tabungan Nikah"
          : "Pengeluaran",
      tx.sub_type,
      tx.counterparty,
      tx.bank_info,
      tx.category,
      tx.amount,
      tx.fee,
      tx.total_amount,
      tx.reference_no ?? "",
      tx.note,
      tx.source,
    ]);

    const csvLines = [header, ...rows].map((row) =>
      row.map(escapeCsvCell).join(",")
    );
    const csvContent = "\uFEFF" + csvLines.join("\r\n");

    const filename = `nabung-nisha-${resolvedMonth}-${periodMode}.csv`;
    return new NextResponse(csvContent, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}"`,
      },
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Gagal mengekspor CSV.";
    return NextResponse.json({ message }, { status: 500 });
  }
}
