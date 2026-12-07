import {
  ArrowDownLeft,
  ArrowUpRight,
  Gem,
  QrCode,
  Smartphone,
  Wallet,
} from "lucide-react";
import { formatJakartaDate, formatJakartaTime, formatRupiah } from "@/lib/format";
import type { Transaction } from "@/lib/types";

export function TransactionRow({
  tx,
  onClick,
}: {
  tx: Transaction;
  onClick?: (tx: Transaction) => void;
}) {
  const isIncome = tx.type === "income";
  const isSaving = tx.type === "saving";

  const Icon = isIncome
    ? ArrowDownLeft
    : isSaving
      ? Gem
      : tx.sub_type === "qris"
        ? QrCode
        : tx.sub_type === "topup"
          ? Smartphone
          : tx.sub_type === "manual"
            ? Wallet
            : ArrowUpRight;

  const badgeStyle = isIncome
    ? "bg-sky-50 text-sky-600"
    : isSaving
      ? "bg-emerald-50 text-emerald-600"
      : "bg-rose-50 text-rose-600";

  const amountColor = isIncome
    ? "text-sky-600"
    : isSaving
      ? "text-emerald-600"
      : "text-slate-900";

  const amountPrefix = isIncome ? "+" : isSaving ? "+" : "-";
  const shownAmount = tx.type === "expense" ? tx.total_amount : tx.amount;

  return (
    <button
      type="button"
      onClick={() => onClick?.(tx)}
      className="flex w-full items-center gap-3 rounded-2xl bg-white p-3.5 text-left transition active:scale-[0.99] hover:bg-slate-50/80"
    >
      <div
        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${badgeStyle}`}
      >
        <Icon className="h-5 w-5" />
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2">
          <p className="truncate text-sm font-semibold text-slate-900">
            {tx.counterparty}
          </p>
          <p
            className={`shrink-0 text-sm font-bold tabular-nums ${amountColor}`}
          >
            {amountPrefix}
            {formatRupiah(shownAmount)}
          </p>
        </div>

        <div className="mt-0.5 flex items-center justify-between gap-2 text-[11px] text-slate-500">
          <span className="truncate">
            {tx.category}
            {tx.fee > 0 ? ` • Adm ${formatRupiah(tx.fee)}` : ""}
          </span>
          <span className="shrink-0 tabular-nums">
            {formatJakartaDate(tx.occurred_at)} ·{" "}
            {formatJakartaTime(tx.occurred_at)}
          </span>
        </div>
      </div>
    </button>
  );
}
