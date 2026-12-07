"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Gem,
  Store,
} from "lucide-react";
import { useAppPreferences } from "@/components/AppPreferencesProvider";
import { getCategoryStyle } from "@/components/CategoryMeta";
import { AnalyticsSkeleton } from "@/components/Skeletons";
import { getCurrentMonthKeyClient, shiftMonthKey } from "@/lib/format";
import { getActivePeriodMonthKey } from "@/lib/period";
import type { DashboardSummary, PeriodMode, Settings } from "@/lib/types";

export default function AnalitikPage() {
  const { formatMoney } = useAppPreferences();

  const [month, setMonth] = useState(getCurrentMonthKeyClient);
  const [periodMode, setPeriodMode] = useState<PeriodMode>("calendar");
  const [initializedPeriod, setInitializedPeriod] = useState(false);
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/settings", { cache: "no-store" })
      .then((res) => res.json())
      .then((data: { settings?: Settings }) => {
        if (data.settings) {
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

  const loadAnalytics = useCallback(async () => {
    if (!initializedPeriod) return;
    setLoading(true);
    try {
      const res = await fetch(
        `/api/dashboard?month=${encodeURIComponent(month)}&mode=${encodeURIComponent(
          periodMode
        )}`,
        { cache: "no-store" }
      );
      if (res.ok) {
        setSummary((await res.json()) as DashboardSummary);
      }
    } finally {
      setLoading(false);
    }
  }, [initializedPeriod, month, periodMode]);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  const categories = summary?.categoryBreakdown ?? [];
  const expenseCategories = categories.filter((c) => c.total > 0);
  const budgetedCategories = categories.filter((c) => c.budget > 0);
  const totalExpense = summary?.monthExpense ?? 0;
  const trends = summary?.monthlyTrends ?? [];
  const maxTrendValue = Math.max(
    1,
    ...trends.flatMap((t) => [t.expense, t.saving])
  );

  const radius = 56;
  const circumference = 2 * Math.PI * radius;
  let accumulatedOffset = 0;

  return (
    <div className="space-y-5 px-4 pt-5">
      <header>
        <h1 className="text-xl font-extrabold text-slate-900 dark:text-slate-100">
          Analitik
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Pantau budget kategori, milestone nikah, dan bocor halus
        </p>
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
        <p className="text-sm font-bold text-slate-900 dark:text-slate-100">
          {summary?.periodLabel ?? month}
        </p>
        <button
          type="button"
          onClick={() => setMonth((m) => shiftMonthKey(m, 1))}
          className="rounded-xl p-1.5 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
        >
          <ChevronRight className="h-5 w-5" />
        </button>
      </div>

      {loading ? (
        <AnalyticsSkeleton />
      ) : (
        <>
          {/* Expense Breakdown Donut */}
          <section className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              Distribusi Pengeluaran
            </h2>

            {expenseCategories.length === 0 ? (
              <p className="py-8 text-center text-xs text-slate-400">
                Belum ada pengeluaran pada periode ini.
              </p>
            ) : (
              <div className="mt-4 flex flex-col items-center gap-5 sm:flex-row">
                <div className="relative flex h-36 w-36 shrink-0 items-center justify-center">
                  <svg className="h-36 w-36 -rotate-90" viewBox="0 0 140 140">
                    <circle
                      cx="70"
                      cy="70"
                      r={radius}
                      fill="transparent"
                      className="stroke-slate-100 dark:stroke-slate-800"
                      strokeWidth="18"
                    />
                    {expenseCategories.map((cat) => {
                      const sliceLen =
                        totalExpense > 0
                          ? (cat.total / totalExpense) * circumference
                          : 0;
                      const dashArray = `${sliceLen} ${circumference - sliceLen}`;
                      const dashOffset = -accumulatedOffset;
                      accumulatedOffset += sliceLen;
                      const { barColor } = getCategoryStyle(
                        cat.category,
                        "expense"
                      );
                      return (
                        <circle
                          key={cat.category}
                          cx="70"
                          cy="70"
                          r={radius}
                          fill="transparent"
                          stroke={barColor}
                          strokeWidth="18"
                          strokeDasharray={dashArray}
                          strokeDashoffset={dashOffset}
                        />
                      );
                    })}
                  </svg>
                  <div className="absolute text-center">
                    <p className="text-[10px] font-medium text-slate-400">
                      Total Keluar
                    </p>
                    <p className="text-xs font-extrabold text-slate-900 tabular-nums dark:text-slate-100">
                      {formatMoney(totalExpense, true)}
                    </p>
                  </div>
                </div>

                <div className="w-full space-y-2">
                  {expenseCategories.map((cat) => {
                    const { barColor } = getCategoryStyle(
                      cat.category,
                      "expense"
                    );
                    return (
                      <div
                        key={cat.category}
                        className="flex items-center justify-between text-xs"
                      >
                        <div className="flex items-center gap-2">
                          <span
                            className="h-2.5 w-2.5 rounded-full"
                            style={{ backgroundColor: barColor }}
                          />
                          <span className="font-medium text-slate-700 dark:text-slate-300">
                            {cat.category}
                          </span>
                        </div>
                        <span className="font-bold text-slate-900 tabular-nums dark:text-slate-100">
                          {formatMoney(cat.total)}{" "}
                          <span className="font-normal text-slate-400">
                            ({cat.percentage}%)
                          </span>
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </section>

          {/* Budget per Category */}
          {budgetedCategories.length > 0 ? (
            <section className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
              <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                Pagu Budget Kategori
              </h2>
              <div className="mt-3 space-y-3">
                {budgetedCategories.map((cat) => {
                  const pct = cat.budgetPercent ?? 0;
                  const barClass =
                    pct >= 100
                      ? "bg-rose-500"
                      : pct >= 80
                        ? "bg-amber-500"
                        : "bg-emerald-500";
                  const textClass =
                    pct >= 100
                      ? "text-rose-600 dark:text-rose-400"
                      : pct >= 80
                        ? "text-amber-600 dark:text-amber-400"
                        : "text-emerald-600 dark:text-emerald-400";
                  return (
                    <div key={cat.category} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-slate-700 dark:text-slate-200">
                          {cat.category}
                        </span>
                        <span className={`font-bold tabular-nums ${textClass}`}>
                          {formatMoney(cat.total)} / {formatMoney(cat.budget)} (
                          {pct}%)
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                        <div
                          className={`h-full rounded-full transition-all ${barClass}`}
                          style={{ width: `${Math.min(100, pct)}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          ) : null}

          {/* Wedding Milestones */}
          {summary && summary.weddingMilestones.length > 0 ? (
            <section className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Gem className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                  <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    Pos Biaya Nikah
                  </h2>
                </div>
                <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400">
                  {summary.completedMilestonesCount}/
                  {summary.weddingMilestones.length} Lunas
                </span>
              </div>

              <div className="mt-3 space-y-3">
                {summary.weddingMilestones.map((m) => (
                  <div
                    key={m.id}
                    className="rounded-2xl bg-slate-50 p-3 dark:bg-slate-800/70"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="inline-flex items-center gap-1.5 font-semibold text-slate-800 dark:text-slate-100">
                        {m.completed ? (
                          <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                        ) : null}
                        {m.name}
                      </span>
                      <span
                        className={`font-bold tabular-nums ${
                          m.completed
                            ? "text-emerald-600 dark:text-emerald-400"
                            : "text-slate-600 dark:text-slate-300"
                        }`}
                      >
                        {m.completed ? "Lunas" : `${m.progressPercent}%`}
                      </span>
                    </div>
                    <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                      <div
                        className="h-full rounded-full bg-emerald-500 transition-all"
                        style={{
                          width: `${Math.min(100, m.progressPercent)}%`,
                        }}
                      />
                    </div>
                    <p className="mt-1.5 text-[11px] text-slate-500 tabular-nums dark:text-slate-400">
                      Terkumpul {formatMoney(m.allocated)} dari{" "}
                      {formatMoney(m.target)}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          ) : null}

          {/* Bocor Halus: Admin Fee & Top Merchants */}
          <section className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-amber-500" />
              <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                Deteksi Bocor Halus
              </h2>
            </div>

            <div className="mt-3 rounded-2xl bg-amber-50 p-3.5 dark:bg-amber-950/50">
              <p className="text-xs text-amber-800 dark:text-amber-300">
                Total Biaya Admin Transfer & Top-up periode ini
              </p>
              <p className="mt-1 text-lg font-extrabold text-amber-900 tabular-nums dark:text-amber-200">
                {formatMoney(summary?.monthFee ?? 0)}
              </p>
            </div>

            <div className="mt-4">
              <p className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400">
                <Store className="h-3.5 w-3.5" />
                Top 3 Tujuan / Merchant Pengeluaran
              </p>
              {summary && summary.topMerchants.length > 0 ? (
                <div className="mt-2 space-y-2">
                  {summary.topMerchants.map((m, idx) => (
                    <div
                      key={m.counterparty}
                      className="flex items-center justify-between rounded-2xl bg-slate-50 px-3.5 py-2.5 text-xs dark:bg-slate-800/70"
                    >
                      <span className="font-semibold text-slate-800 dark:text-slate-200">
                        {idx + 1}. {m.counterparty}{" "}
                        <span className="font-normal text-slate-400">
                          ({m.count}x)
                        </span>
                      </span>
                      <span className="font-bold text-slate-900 tabular-nums dark:text-slate-100">
                        {formatMoney(m.total)}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="mt-2 text-xs text-slate-400">
                  Belum ada data merchant periode ini.
                </p>
              )}
            </div>
          </section>

          {/* 6 Periods Trend */}
          <section className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                Tren 6 Periode Terakhir
              </h2>
              <div className="flex items-center gap-3 text-[11px] font-medium">
                <span className="flex items-center gap-1 text-emerald-700 dark:text-emerald-400">
                  <span className="h-2 w-2 rounded-full bg-emerald-500" />
                  Tabungan
                </span>
                <span className="flex items-center gap-1 text-rose-600 dark:text-rose-400">
                  <span className="h-2 w-2 rounded-full bg-rose-400" />
                  Keluar
                </span>
              </div>
            </div>

            <div className="mt-5 grid grid-cols-6 items-end gap-2 pt-2">
              {trends.map((item) => {
                const savingHeight = Math.round(
                  (item.saving / maxTrendValue) * 100
                );
                const expenseHeight = Math.round(
                  (item.expense / maxTrendValue) * 100
                );
                return (
                  <div
                    key={item.month}
                    className="flex flex-col items-center gap-1.5"
                  >
                    <div className="flex h-28 w-full items-end justify-center gap-1">
                      <div
                        title={`Tabungan: ${formatMoney(item.saving)}`}
                        className="w-3 rounded-t-md bg-emerald-500 transition-all"
                        style={{
                          height: `${Math.max(savingHeight, item.saving > 0 ? 6 : 2)}%`,
                        }}
                      />
                      <div
                        title={`Keluar: ${formatMoney(item.expense)}`}
                        className="w-3 rounded-t-md bg-rose-400 transition-all"
                        style={{
                          height: `${Math.max(expenseHeight, item.expense > 0 ? 6 : 2)}%`,
                        }}
                      />
                    </div>
                    <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      {item.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
