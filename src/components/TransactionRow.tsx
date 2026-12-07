"use client";

import { useAppPreferences } from "@/components/AppPreferencesProvider";
import { getCategoryStyle } from "@/components/CategoryMeta";
import {
  formatJakartaDate,
  formatJakartaTime,
  formatRupiah,
} from "@/lib/format";
import type { Transaction } from "@/lib/types";

export function TransactionRow({
  tx,
  onClick,
}: {
  tx: Transaction;
  onClick?: (tx: Transaction) => void;
}) {
  const { hideAmounts, formatMoney } = useAppPreferences();
  const isIncome = tx.type === "income";
  const isSaving = tx.type === "saving";

  const { icon: Icon, badgeClass } = getCategoryStyle(tx.category, tx.type);

  const amountColor = isIncome
    ? "text-sky-600 dark:text-sky-400"
    : isSaving
      ? "text-emerald-600 dark:text-emerald-400"
      : "text-slate-900 dark:text-slate-100";

  const amountPrefix = isIncome ? "+" : isSaving ? "+" : "-";
  const shownAmount = tx.type === "expense" ? tx.total_amount : tx.amount;

  return (
    <button
      type="button"
      onClick={() => onClick?.(tx)}
      className="flex w-full items-center gap-3 rounded-2xl border border-slate-200/60 bg-white p-3.5 text-left transition active:scale-[0.99] hover:bg-slate-50/80 dark:border-slate-800/80 dark:bg-slate-900 dark:hover:bg-slate-800/80"
    >
      <div
        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${badgeClass}`}
      >
        <Icon className="h-5 w-5" />
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2">
          <p className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
            {tx.counterparty}
          </p>
          <p
            className={`shrink-0 text-sm font-bold tabular-nums ${amountColor}`}
          >
            {hideAmounts ? "Rp ••••••" : `${amountPrefix}${formatRupiah(shownAmount)}`}
          </p>
        </div>

        <div className="mt-0.5 flex items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
          <span className="truncate">
            {tx.category}
            {tx.fee > 0 ? ` • Adm ${formatMoney(tx.fee)}` : ""}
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
