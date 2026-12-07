"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Plus, Search } from "lucide-react";
import {
  AddTransactionModal,
  EditTransactionModal,
} from "@/components/TransactionModal";
import { TransactionRow } from "@/components/TransactionRow";
import {
  formatJakartaDate,
  formatMonthLabel,
  formatRupiah,
  getCurrentMonthKeyClient,
  shiftMonthKey,
} from "@/lib/format";
import type { Transaction, TransactionType } from "@/lib/types";

export default function TransaksiPage() {
  const [month, setMonth] = useState(getCurrentMonthKeyClient);
  const [typeFilter, setTypeFilter] = useState<TransactionType | "all">("all");
  const [search, setSearch] = useState("");
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [defaultSalary, setDefaultSalary] = useState(5_000_000);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState("");
  const [addOpen, setAddOpen] = useState(false);
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);

  const loadTransactions = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ month, type: typeFilter });
      if (search.trim()) params.set("search", search.trim());

      const [txRes, setRes] = await Promise.all([
        fetch(`/api/transactions?${params.toString()}`, { cache: "no-store" }),
        fetch("/api/settings", { cache: "no-store" }),
      ]);

      if (txRes.ok) {
        const data = (await txRes.json()) as { transactions: Transaction[] };
        setTransactions(data.transactions);
      }
      if (setRes.ok) {
        const sData = (await setRes.json()) as {
          settings?: { default_salary: number };
        };
        if (sData.settings?.default_salary) {
          setDefaultSalary(sData.settings.default_salary);
        }
      }
    } finally {
      setLoading(false);
    }
  }, [month, typeFilter, search]);

  useEffect(() => {
    loadTransactions();
  }, [loadTransactions]);

  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(""), 3500);
  }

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

  return (
    <div className="space-y-4 px-4 pt-5">
      <header className="flex items-center justify-between">
        <h1 className="text-xl font-extrabold text-slate-900">Transaksi</h1>
        <button
          type="button"
          onClick={() => setAddOpen(true)}
          className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs active:scale-[0.98]"
        >
          <Plus className="h-4 w-4" />
          Tambah / Paste
        </button>
      </header>

      {toast ? (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-800">
          {toast}
        </div>
      ) : null}

      {/* Month Switcher */}
      <div className="flex items-center justify-between rounded-2xl border border-slate-200/80 bg-white px-3 py-2">
        <button
          type="button"
          onClick={() => setMonth((m) => shiftMonthKey(m, -1))}
          className="rounded-xl p-1.5 text-slate-500 hover:bg-slate-100"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>
        <div className="text-center">
          <p className="text-sm font-bold text-slate-900">
            {formatMonthLabel(month)}
          </p>
          <p className="text-[11px] text-slate-500 tabular-nums">
            {transactions.length} transaksi · Total {formatRupiah(totalShown)}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setMonth((m) => shiftMonthKey(m, 1))}
          className="rounded-xl p-1.5 text-slate-500 hover:bg-slate-100"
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
          className="w-full rounded-2xl border border-slate-200/80 bg-white py-2.5 pl-10 pr-4 text-sm outline-none focus:border-emerald-500"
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
                ? "bg-slate-900 text-white"
                : "border border-slate-200 bg-white text-slate-600"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Grouped List */}
      {loading ? (
        <div className="rounded-2xl bg-white p-8 text-center text-xs text-slate-400">
          Memuat daftar transaksi...
        </div>
      ) : groupedByDate.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-8 text-center">
          <p className="text-sm font-semibold text-slate-700">
            Tidak ada transaksi pada filter ini
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Coba pindah bulan atau tempel contoh teks email Livin&apos; lewat
            tombol <strong>Tambah / Paste</strong>.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {groupedByDate.map(([dateLabel, items]) => (
            <div key={dateLabel} className="space-y-2">
              <p className="px-1 text-xs font-bold text-slate-500">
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
