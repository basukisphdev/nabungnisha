"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Banknote,
  CalendarClock,
  CheckCircle2,
  Eye,
  EyeOff,
  Gem,
  Lock,
  Moon,
  Plus,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Sun,
} from "lucide-react";
import { useAppPreferences } from "@/components/AppPreferencesProvider";
import { HomeSkeleton } from "@/components/Skeletons";
import {
  AddTransactionModal,
  EditTransactionModal,
} from "@/components/TransactionModal";
import { TransactionRow } from "@/components/TransactionRow";
import { formatJakartaTime } from "@/lib/format";
import type {
  DashboardSummary,
  PeriodMode,
  SyncResult,
  Transaction,
} from "@/lib/types";

export default function HomePage() {
  const {
    resolvedDark,
    setTheme,
    hideAmounts,
    toggleHideAmounts,
    formatMoney,
    showToast,
  } = useAppPreferences();

  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [switchingMode, setSwitchingMode] = useState(false);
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

  async function handleSyncMandiri() {
    setSyncing(true);
    try {
      const res = await fetch("/api/sync/mandiri", { method: "POST" });
      const data = (await res.json()) as SyncResult;
      showToast(data.message, data.ok ? "success" : "error");
      await loadDashboard();
    } catch {
      showToast("Gagal menghubungi server sync Mandiri.", "error");
    } finally {
      setSyncing(false);
    }
  }

  async function handleTogglePeriodMode() {
    if (!summary || switchingMode) return;
    const nextMode: PeriodMode =
      summary.periodMode === "payday" ? "calendar" : "payday";
    setSwitchingMode(true);
    try {
      const res = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ period_mode: nextMode }),
      });
      if (res.ok) {
        showToast(
          nextMode === "payday"
            ? `Mode Siklus Gajian aktif (tgl ${summary.settings.payday_day})`
            : "Mode Bulan Kalender aktif"
        );
        await loadDashboard();
      }
    } finally {
      setSwitchingMode(false);
    }
  }

  const weddingTarget = summary?.settings.wedding_target ?? 50_000_000;
  const totalSaving = summary?.totalSavingAllTime ?? 0;
  const progressPct = summary?.weddingProgressPercent ?? 0;
  const monthIncome = summary?.monthIncome ?? 0;
  const monthExpense = summary?.monthExpense ?? 0;
  const monthFee = summary?.monthFee ?? 0;
  const safeRemaining = summary?.safeRemaining ?? 0;
  const dailySafe = summary?.dailySafeToSpend ?? 0;
  const daysLeft = summary?.daysUntilPayday ?? 1;

  const nextMilestone =
    summary?.weddingMilestones.find((m) => !m.completed) ??
    summary?.weddingMilestones[summary.weddingMilestones.length - 1];

  return (
    <div className="space-y-4 px-4 pt-5">
      {/* Header */}
      <header className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <button
            type="button"
            onClick={handleTogglePeriodMode}
            disabled={switchingMode || !summary}
            title="Ketuk untuk ganti mode Siklus Gajian / Kalender"
            className="inline-flex items-center gap-1 rounded-full bg-slate-200/70 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600 transition hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
          >
            <CalendarClock className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />
            <span className="truncate">
              {summary ? summary.periodLabel : "Memuat..."}
            </span>
          </button>
          <h1 className="mt-0.5 text-xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100">
            Nabung Nisha
          </h1>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={toggleHideAmounts}
            aria-label={hideAmounts ? "Tampilkan saldo" : "Sensor saldo"}
            className="flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 transition active:scale-95 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
          >
            {hideAmounts ? (
              <EyeOff className="h-4 w-4" />
            ) : (
              <Eye className="h-4 w-4" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setTheme(resolvedDark ? "light" : "dark")}
            aria-label="Ganti tema terang/gelap"
            className="flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 transition active:scale-95 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
          >
            {resolvedDark ? (
              <Sun className="h-4 w-4 text-amber-400" />
            ) : (
              <Moon className="h-4 w-4" />
            )}
          </button>

          {summary?.pinEnabled ? (
            <button
              type="button"
              onClick={() => window.dispatchEvent(new Event("nabung:lock"))}
              aria-label="Kunci aplikasi"
              title="Kunci aplikasi"
              className="flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 transition active:scale-95 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
            >
              <Lock className="h-4 w-4" />
            </button>
          ) : null}

          <div className="flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-medium text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
            <span
              className={`h-2 w-2 rounded-full ${
                summary?.imapConfigured ? "bg-emerald-500" : "bg-amber-400"
              }`}
            />
            <span className="hidden xs:inline">
              {summary?.imapConfigured ? "Livin' Auto" : "Lokal"}
            </span>
          </div>
        </div>
      </header>

      {loading ? (
        <HomeSkeleton />
      ) : (
        <>
          {/* Hero Wedding Goal Card */}
          <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-emerald-600 via-emerald-600 to-teal-700 p-5 text-white shadow-lg shadow-emerald-600/20 dark:from-emerald-700 dark:via-emerald-800 dark:to-teal-900">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-semibold backdrop-blur-xs">
                    <Gem className="h-3.5 w-3.5" />
                    Tabungan Nikah
                  </span>
                  {summary && summary.weddingMilestones.length > 0 ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2 py-1 text-[10px] font-semibold">
                      <CheckCircle2 className="h-3 w-3" />
                      {summary.completedMilestonesCount}/
                      {summary.weddingMilestones.length} Pos
                    </span>
                  ) : null}
                </div>
                <p className="mt-3 text-3xl font-extrabold tracking-tight tabular-nums">
                  {formatMoney(totalSaving)}
                </p>
                <p className="mt-0.5 text-xs text-emerald-100 tabular-nums">
                  dari target {formatMoney(weddingTarget)}
                </p>
              </div>

              <div className="shrink-0 rounded-2xl bg-white/15 px-3 py-2 text-right backdrop-blur-xs">
                <p className="text-lg font-extrabold tabular-nums">
                  {progressPct}%
                </p>
                <p className="text-[10px] text-emerald-100">Terkumpul</p>
              </div>
            </div>

            <div className="mt-4 h-2.5 w-full overflow-hidden rounded-full bg-white/20">
              <div
                className="h-full rounded-full bg-white transition-all duration-500"
                style={{
                  width: `${Math.max(progressPct, totalSaving > 0 ? 3 : 0)}%`,
                }}
              />
            </div>

            <div className="mt-3 flex items-center justify-between gap-2 text-[11px] text-emerald-50">
              <span className="inline-flex items-center gap-1 truncate">
                <Sparkles className="h-3.5 w-3.5 shrink-0" />
                {summary?.estimatedGoalDateLabel
                  ? `Estimasi: ${summary.estimatedGoalDateLabel}`
                  : "Mulai setor tabungan nikah pertamamu!"}
              </span>
              {summary?.settings.last_synced_at ? (
                <span className="shrink-0 opacity-80">
                  Sync {formatJakartaTime(summary.settings.last_synced_at)}
                </span>
              ) : null}
            </div>
          </section>

          {/* Cashflow Summary — 2 Kolom + Full-Width Sisa Aman & Jatah Harian */}
          <section className="rounded-3xl border border-slate-200/80 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                Ringkasan Periode Ini
              </span>
              {monthFee > 0 ? (
                <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-700 tabular-nums dark:bg-amber-950/60 dark:text-amber-300">
                  Admin: {formatMoney(monthFee)}
                </span>
              ) : null}
            </div>

            <div className="mt-3 grid grid-cols-2 gap-2.5">
              <div className="rounded-2xl bg-slate-50 p-3.5 dark:bg-slate-800/70">
                <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  Gaji Masuk
                </p>
                <p className="mt-1 text-base font-extrabold text-sky-600 tabular-nums dark:text-sky-400">
                  {formatMoney(monthIncome)}
                </p>
              </div>
              <div className="rounded-2xl bg-slate-50 p-3.5 dark:bg-slate-800/70">
                <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  Total Keluar
                </p>
                <p className="mt-1 text-base font-extrabold text-rose-600 tabular-nums dark:text-rose-400">
                  {formatMoney(monthExpense)}
                </p>
              </div>
            </div>

            {/* Full-width Sisa Aman + Daily Safe-to-Spend */}
            <div className="mt-2.5 rounded-2xl bg-emerald-50/80 p-3.5 dark:bg-emerald-950/40">
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-xs font-semibold text-emerald-800 dark:text-emerald-300">
                  Sisa Uang Aman
                </span>
                <span
                  className={`text-lg font-extrabold tabular-nums ${
                    safeRemaining < 0
                      ? "text-rose-600 dark:text-rose-400"
                      : "text-emerald-700 dark:text-emerald-300"
                  }`}
                >
                  {formatMoney(safeRemaining)}
                </span>
              </div>

              <div className="mt-2 flex items-center justify-between border-t border-emerald-200/70 pt-2 text-[11px] text-emerald-800/90 dark:border-emerald-900/60 dark:text-emerald-200/90">
                <span>Batas jajan harian ({daysLeft} hari ke gajian)</span>
                <strong className="text-xs font-extrabold tabular-nums">
                  {safeRemaining > 0
                    ? `${formatMoney(dailySafe)}/hr`
                    : formatMoney(0)}
                </strong>
              </div>
            </div>

            {summary && summary.monthSaving > 0 ? (
              <div className="mt-2.5 flex items-center gap-2 rounded-2xl bg-slate-50 px-3 py-2 text-xs text-slate-700 dark:bg-slate-800/60 dark:text-slate-300">
                <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                <span>
                  Periode ini menyisihkan{" "}
                  <strong className="tabular-nums text-emerald-700 dark:text-emerald-400">
                    {formatMoney(summary.monthSaving)}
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
              className="flex flex-col items-center justify-center gap-1.5 rounded-2xl border border-slate-200/80 bg-white p-3.5 text-xs font-semibold text-slate-700 shadow-xs transition active:scale-[0.98] dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
            >
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-50 text-sky-600 dark:bg-sky-950/60 dark:text-sky-400">
                <Banknote className="h-5 w-5" />
              </div>
              Gajian Masuk
            </button>

            <button
              type="button"
              onClick={handleSyncMandiri}
              disabled={syncing}
              className="flex flex-col items-center justify-center gap-1.5 rounded-2xl border border-slate-200/80 bg-white p-3.5 text-xs font-semibold text-slate-700 shadow-xs transition active:scale-[0.98] disabled:opacity-60 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
            >
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400">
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
              className="flex flex-col items-center justify-center gap-1.5 rounded-2xl border border-slate-200/80 bg-white p-3.5 text-xs font-semibold text-slate-700 shadow-xs transition active:scale-[0.98] dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
            >
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                <Plus className="h-5 w-5" />
              </div>
              Catat / Paste
            </button>
          </section>

          {/* Next Wedding Milestone Preview */}
          {nextMilestone ? (
            <Link
              href="/analitik"
              className="block rounded-2xl border border-slate-200/80 bg-white p-3.5 transition hover:bg-slate-50/80 dark:border-slate-800 dark:bg-slate-900 dark:hover:bg-slate-800/80"
            >
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-700 dark:text-slate-200">
                  Fokus Pos: {nextMilestone.name}
                </span>
                <span className="font-bold text-emerald-600 tabular-nums dark:text-emerald-400">
                  {nextMilestone.completed
                    ? "Lunas!"
                    : `${nextMilestone.progressPercent}%`}
                </span>
              </div>
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                <div
                  className="h-full rounded-full bg-emerald-500 transition-all"
                  style={{
                    width: `${Math.min(100, nextMilestone.progressPercent)}%`,
                  }}
                />
              </div>
              <p className="mt-1.5 text-[11px] text-slate-500 tabular-nums dark:text-slate-400">
                {formatMoney(nextMilestone.allocated)} dari{" "}
                {formatMoney(nextMilestone.target)} · Ketuk untuk lihat semua pos
              </p>
            </Link>
          ) : null}

          {/* Recent Transactions */}
          <section className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                Transaksi Terbaru
              </h2>
              <Link
                href="/transaksi"
                className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400"
              >
                Lihat semua
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {summary && summary.recentTransactions.length > 0 ? (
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
              <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-6 text-center dark:border-slate-700 dark:bg-slate-900">
                <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                  Belum ada transaksi tercatat
                </p>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Tekan <strong>Sync Mandiri</strong> untuk tarik email
                  Livin&apos;, atau coba fitur <strong>Catat / Paste</strong>{" "}
                  untuk tes teks email Mandiri sekarang.
                </p>
              </div>
            )}
          </section>
        </>
      )}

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
