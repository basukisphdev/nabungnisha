"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Banknote,
  Gem,
  Plus,
  RefreshCw,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import {
  AddTransactionModal,
  EditTransactionModal,
} from "@/components/TransactionModal";
import { TransactionRow } from "@/components/TransactionRow";
import {
  formatJakartaTime,
  formatMonthLabel,
  formatRupiah,
} from "@/lib/format";
import type { DashboardSummary, SyncResult, Transaction } from "@/lib/types";

export default function HomePage() {
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [toast, setToast] = useState<string>("");
  const [modalOpen, setModalOpen] = useState(false);
  const [modalTab, setModalTab] = useState<"manual" | "salary" | "paste">(
    "manual"
  );
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);

  const loadDashboard = useCallback(async () => {
    try {
      const res = await fetch("/api/dashboard", { cache: "no-store" });
      if (res.ok) {
        const data = (await res.json()) as DashboardSummary;
        setSummary(data);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(""), 4000);
  }

  async function handleSyncMandiri() {
    setSyncing(true);
    try {
      const res = await fetch("/api/sync/mandiri", { method: "POST" });
      const data = (await res.json()) as SyncResult;
      showToast(data.message);
      await loadDashboard();
    } catch {
      showToast("Gagal menghubungi server sync Mandiri.");
    } finally {
      setSyncing(false);
    }
  }

  const weddingTarget = summary?.settings.wedding_target ?? 50_000_000;
  const totalSaving = summary?.totalSavingAllTime ?? 0;
  const progressPct = summary?.weddingProgressPercent ?? 0;
  const monthIncome = summary?.monthIncome ?? 0;
  const monthExpense = summary?.monthExpense ?? 0;
  const monthFee = summary?.monthFee ?? 0;
  const safeRemaining = summary?.safeRemaining ?? 0;

  return (
    <div className="space-y-5 px-4 pt-5">
      {/* Header */}
      <header className="flex items-center justify-between">
        <div>
          <p className="text-xs font-medium text-slate-500">
            {summary ? formatMonthLabel(summary.month) : "Memuat..."}
          </p>
          <h1 className="text-xl font-extrabold tracking-tight text-slate-900">
            Nabung Nisha
          </h1>
        </div>
        <div className="flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-600">
          <span
            className={`h-2 w-2 rounded-full ${
              summary?.imapConfigured ? "bg-emerald-500" : "bg-amber-400"
            }`}
          />
          {summary?.imapConfigured ? "Livin' Auto" : "Mode Lokal"}
        </div>
      </header>

      {toast ? (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-800 shadow-xs">
          {toast}
        </div>
      ) : null}

      {/* Hero Wedding Goal Card */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-emerald-600 via-emerald-600 to-teal-700 p-5 text-white shadow-lg shadow-emerald-600/20">
        <div className="flex items-start justify-between">
          <div>
            <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-semibold backdrop-blur-xs">
              <Gem className="h-3.5 w-3.5" />
              Tabungan Nikah
            </span>
            <p className="mt-3 text-3xl font-extrabold tracking-tight tabular-nums">
              {loading ? "Rp ..." : formatRupiah(totalSaving)}
            </p>
            <p className="mt-0.5 text-xs text-emerald-100 tabular-nums">
              dari target {formatRupiah(weddingTarget)}
            </p>
          </div>

          <div className="rounded-2xl bg-white/15 px-3 py-2 text-right backdrop-blur-xs">
            <p className="text-lg font-extrabold tabular-nums">
              {progressPct}%
            </p>
            <p className="text-[10px] text-emerald-100">Terkumpul</p>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="mt-4 h-2.5 w-full overflow-hidden rounded-full bg-white/20">
          <div
            className="h-full rounded-full bg-white transition-all duration-500"
            style={{ width: `${Math.max(progressPct, totalSaving > 0 ? 3 : 0)}%` }}
          />
        </div>

        <div className="mt-3 flex items-center justify-between text-[11px] text-emerald-50">
          <span className="inline-flex items-center gap-1">
            <Sparkles className="h-3.5 w-3.5" />
            {summary?.estimatedGoalDateLabel
              ? `Estimasi tercapai: ${summary.estimatedGoalDateLabel}`
              : "Mulai setor tabungan nikah pertamamu!"}
          </span>
          {summary?.settings.last_synced_at ? (
            <span className="opacity-80">
              Sync {formatJakartaTime(summary.settings.last_synced_at)}
            </span>
          ) : null}
        </div>
      </section>

      {/* Monthly Cashflow Summary */}
      <section className="rounded-3xl border border-slate-200/80 bg-white p-4 shadow-xs">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-500">
            Ringkasan Bulan Ini
          </span>
          {monthFee > 0 ? (
            <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-700 tabular-nums">
              Biaya Admin: {formatRupiah(monthFee)}
            </span>
          ) : null}
        </div>

        <div className="mt-3 grid grid-cols-3 gap-2">
          <div className="rounded-2xl bg-slate-50 p-3">
            <p className="text-[11px] font-medium text-slate-500">Gaji Masuk</p>
            <p className="mt-1 truncate text-sm font-bold text-sky-600 tabular-nums">
              {formatRupiah(monthIncome)}
            </p>
          </div>
          <div className="rounded-2xl bg-slate-50 p-3">
            <p className="text-[11px] font-medium text-slate-500">Keluar</p>
            <p className="mt-1 truncate text-sm font-bold text-rose-600 tabular-nums">
              {formatRupiah(monthExpense)}
            </p>
          </div>
          <div className="rounded-2xl bg-emerald-50/70 p-3">
            <p className="text-[11px] font-medium text-emerald-700">
              Sisa Aman
            </p>
            <p
              className={`mt-1 truncate text-sm font-bold tabular-nums ${
                safeRemaining < 0 ? "text-rose-600" : "text-emerald-700"
              }`}
            >
              {formatRupiah(safeRemaining)}
            </p>
          </div>
        </div>

        {summary && summary.monthSaving > 0 ? (
          <div className="mt-2.5 flex items-center gap-2 rounded-2xl bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
            <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600" />
            <span>
              Bulan ini sudah menyisihkan{" "}
              <strong className="tabular-nums">
                {formatRupiah(summary.monthSaving)}
              </strong>{" "}
              untuk nikah!
            </span>
          </div>
        ) : null}
      </section>

      {/* Quick Actions */}
      <section className="grid grid-cols-3 gap-2.5">
        <button
          type="button"
          onClick={() => {
            setModalTab("salary");
            setModalOpen(true);
          }}
          className="flex flex-col items-center justify-center gap-1.5 rounded-2xl border border-slate-200/80 bg-white p-3.5 text-xs font-semibold text-slate-700 shadow-xs transition active:scale-[0.98]"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-50 text-sky-600">
            <Banknote className="h-5 w-5" />
          </div>
          Gajian Masuk
        </button>

        <button
          type="button"
          onClick={handleSyncMandiri}
          disabled={syncing}
          className="flex flex-col items-center justify-center gap-1.5 rounded-2xl border border-slate-200/80 bg-white p-3.5 text-xs font-semibold text-slate-700 shadow-xs transition active:scale-[0.98] disabled:opacity-60"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
            <RefreshCw
              className={`h-5 w-5 ${syncing ? "animate-spin" : ""}`}
            />
          </div>
          {syncing ? "Menarik..." : "Sync Mandiri"}
        </button>

        <button
          type="button"
          onClick={() => {
            setModalTab("manual");
            setModalOpen(true);
          }}
          className="flex flex-col items-center justify-center gap-1.5 rounded-2xl border border-slate-200/80 bg-white p-3.5 text-xs font-semibold text-slate-700 shadow-xs transition active:scale-[0.98]"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-slate-700">
            <Plus className="h-5 w-5" />
          </div>
          Catat / Paste
        </button>
      </section>

      {/* Recent Transactions */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-900">
            Transaksi Terbaru
          </h2>
          <Link
            href="/transaksi"
            className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600"
          >
            Lihat semua
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {loading ? (
          <div className="rounded-2xl bg-white p-6 text-center text-xs text-slate-400">
            Memuat transaksi...
          </div>
        ) : summary && summary.recentTransactions.length > 0 ? (
          <div className="space-y-2">
            {summary.recentTransactions.map((tx) => (
              <TransactionRow
                key={tx.id}
                tx={tx}
                onClick={(item) => setEditingTx(item)}
              />
            ))}
          </div>
        ) : (
          <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-6 text-center">
            <p className="text-sm font-semibold text-slate-700">
              Belum ada transaksi tercatat
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Tekan <strong>Sync Mandiri</strong> untuk tarik email Livin&apos;,
              atau coba fitur <strong>Catat / Paste</strong> untuk tes teks email
              Mandiri sekarang.
            </p>
          </div>
        )}
      </section>

      <AddTransactionModal
        key={`${modalOpen}-${modalTab}`}
        open={modalOpen}
        defaultSalary={summary?.settings.default_salary ?? 5_000_000}
        initialTab={modalTab}
        onClose={() => setModalOpen(false)}
        onSuccess={(msg) => {
          showToast(msg);
          loadDashboard();
        }}
      />

      <EditTransactionModal
        key={editingTx?.id ?? "edit-closed"}
        tx={editingTx}
        onClose={() => setEditingTx(null)}
        onUpdated={(msg) => {
          showToast(msg);
          loadDashboard();
        }}
      />
    </div>
  );
}
