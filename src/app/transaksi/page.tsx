"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Download, Plus, Search } from "lucide-react";
import { useAppPreferences } from "@/components/AppPreferencesProvider";
import { ListSkeleton } from "@/components/Skeletons";
import {
  AddTransactionModal,
  EditTransactionModal,
} from "@/components/TransactionModal";
import { TransactionRow } from "@/components/TransactionRow";
import {
  formatJakartaDate,
  getCurrentMonthKeyClient,
  shiftMonthKey,
} from "@/lib/format";
import { getActivePeriodMonthKey } from "@/lib/period";
import type { PeriodMode, Settings, Transaction, TransactionType } from "@/lib/types";

export default function TransaksiPage() {
  const { formatMoney, showToast } = useAppPreferences();

  const [month, setMonth] = useState(getCurrentMonthKeyClient);
  const [periodMode, setPeriodMode] = useState<PeriodMode>("calendar");
  const [periodLabel, setPeriodLabel] = useState("");
  const [initializedPeriod, setInitializedPeriod] = useState(false);

  const [typeFilter, setTypeFilter] = useState<TransactionType | "all">("all");
  const [search, setSearch] = useState("");
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [defaultSalary, setDefaultSalary] = useState(5_000_000);
  const [loading, setLoading] = useState(true);
  const [addOpen, setAddOpen] = useState(false);
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);

  useEffect(() => {
    fetch("/api/settings", { cache: "no-store" })
      .then((res) => res.json())
      .then((data: { settings?: Settings }) => {
        if (data.settings) {
          setDefaultSalary(data.settings.default_salary);
          setPeriodMode(data.settings.period_mode);
          setMonth(
            getActivePeriodMonthKey(
              data.settings.period_mode,
              data.settings.payday_day
            )
          );
        }
      })
      .finally(() => setInitializedPeriod(true));
  }, []);

  const loadTransactions = useCallback(async () => {
    if (!initializedPeriod) return;
    setLoading(true);
    try {
      const params = new URLSearchParams({
        month,
        mode: periodMode,
        type: typeFilter,
      });
      if (search.trim()) params.set("search", search.trim());

      const res = await fetch(`/api/transactions?${params.toString()}`, {
        cache: "no-store",
      });

      if (res.ok) {
        const data = (await res.json()) as {
          transactions: Transaction[];
          periodLabel?: string;
        };
        setTransactions(data.transactions);
        if (data.periodLabel) setPeriodLabel(data.periodLabel);
      }
    } finally {
      setLoading(false);
    }
  }, [initializedPeriod, month, periodMode, typeFilter, search]);

  useEffect(() => {
    loadTransactions();
  }, [loadTransactions]);

  const groupedByDate = useMemo(() => {
    const groups = new Map<string, Transaction[]>();
    for (const tx of transactions) {
      const dateLabel = formatJakartaDate(tx.occurred_at);
      const list = groups.get(dateLabel) ?? [];
      list.push(tx);
      groups.set(dateLabel, list);
    }
    return Array.from(groups.entries());
  }, [transactions]);

  const totalShown = useMemo(() => {
    return transactions.reduce((sum, tx) => {
      if (tx.type === "expense") return sum + tx.total_amount;
      return sum + tx.amount;
    }, 0);
  }, [transactions]);

  const exportUrl = `/api/transactions/export?month=${encodeURIComponent(
    month
  )}&mode=${encodeURIComponent(periodMode)}`;

  return (
    <div className="space-y-4 px-4 pt-5">
      <header className="flex items-center justify-between gap-2">
        <h1 className="text-xl font-extrabold text-slate-900 dark:text-slate-100">
          Transaksi
        </h1>
        <div className="flex items-center gap-2">
          <a
            href={exportUrl}
            className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition active:scale-[0.98] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            <Download className="h-3.5 w-3.5" />
            CSV
          </a>
          <button
            type="button"
            onClick={() => setAddOpen(true)}
            className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs active:scale-[0.98]"
          >
            <Plus className="h-4 w-4" />
            Tambah
          </button>
        </div>
      </header>

      {/* Period Switcher */}
      <div className="flex items-center justify-between rounded-2xl border border-slate-200/80 bg-white px-3 py-2 dark:border-slate-800 dark:bg-slate-900">
        <button
          type="button"
          onClick={() => setMonth((m) => shiftMonthKey(m, -1))}
          className="rounded-xl p-1.5 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>
        <div className="text-center">
          <p className="text-sm font-bold text-slate-900 dark:text-slate-100">
            {periodLabel || month}
          </p>
          <p className="text-[11px] text-slate-500 tabular-nums dark:text-slate-400">
            {transactions.length} transaksi · Total {formatMoney(totalShown)}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setMonth((m) => shiftMonthKey(m, 1))}
          className="rounded-xl p-1.5 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
        >
          <ChevronRight className="h-5 w-5" />
        </button>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Cari merchant, kategori, atau no. referensi..."
          className="w-full rounded-2xl border border-slate-200/80 bg-white py-2.5 pl-10 pr-4 text-sm text-slate-900 outline-none focus:border-emerald-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100"
        />
      </div>

      {/* Type Chips */}
      <div className="flex gap-2 overflow-x-auto pb-1 text-xs font-semibold">
        {(
          [
            ["all", "Semua"],
            ["expense", "Pengeluaran"],
            ["saving", "Tabungan Nikah"],
            ["income", "Gaji / Masuk"],
          ] as const
        ).map(([val, label]) => (
          <button
            key={val}
            type="button"
            onClick={() => setTypeFilter(val)}
            className={`shrink-0 rounded-full px-3.5 py-1.5 transition ${
              typeFilter === val
                ? "bg-slate-900 text-white dark:bg-emerald-600"
                : "border border-slate-200 bg-white text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Grouped List */}
      {loading ? (
        <ListSkeleton />
      ) : groupedByDate.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-8 text-center dark:border-slate-700 dark:bg-slate-900">
          <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
            Tidak ada transaksi pada filter ini
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Coba pindah periode atau tempel contoh teks email Livin&apos; lewat
            tombol <strong>Tambah</strong>.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {groupedByDate.map(([dateLabel, items]) => (
            <div key={dateLabel} className="space-y-2">
              <p className="px-1 text-xs font-bold text-slate-500 dark:text-slate-400">
                {dateLabel}
              </p>
              <div className="space-y-2">
                {items.map((tx) => (
                  <TransactionRow
                    key={tx.id}
                    tx={tx}
                    onClick={(item) => setEditingTx(item)}
                  />
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      <AddTransactionModal
        key={`tx-add-${addOpen}`}
        open={addOpen}
        defaultSalary={defaultSalary}
        initialTab="paste"
        onClose={() => setAddOpen(false)}
        onSuccess={(msg) => {
          showToast(msg);
          loadTransactions();
        }}
      />

      <EditTransactionModal
        key={editingTx?.id ?? "tx-edit-closed"}
        tx={editingTx}
        onClose={() => setEditingTx(null)}
        onUpdated={(msg) => {
          showToast(msg);
          loadTransactions();
        }}
      />
    </div>
  );
}
