"use client";

import { useCallback, useEffect, useState } from "react";
import { AlertTriangle, ChevronLeft, ChevronRight, Store } from "lucide-react";
import {
  formatMonthLabel,
  formatRupiah,
  formatShortRupiah,
  getCurrentMonthKeyClient,
  shiftMonthKey,
} from "@/lib/format";
import type { DashboardSummary } from "@/lib/types";

const DONUT_COLORS = [
  "#059669",
  "#0284c7",
  "#d97706",
  "#e11d48",
  "#7c3aed",
  "#0d9488",
  "#64748b",
];

export default function AnalitikPage() {
  const [month, setMonth] = useState(getCurrentMonthKeyClient);
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);

  const loadAnalytics = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/dashboard?month=${month}`, {
        cache: "no-store",
      });
      if (res.ok) {
        setSummary((await res.json()) as DashboardSummary);
      }
    } finally {
      setLoading(false);
    }
  }, [month]);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  const categories = summary?.categoryBreakdown ?? [];
  const totalExpense = summary?.monthExpense ?? 0;
  const trends = summary?.monthlyTrends ?? [];
  const maxTrendValue = Math.max(
    1,
    ...trends.flatMap((t) => [t.expense, t.saving])
  );

  // Build SVG Donut arcs
  const radius = 56;
  const circumference = 2 * Math.PI * radius;
  let accumulatedOffset = 0;

  return (
    <div className="space-y-5 px-4 pt-5">
      <header>
        <h1 className="text-xl font-extrabold text-slate-900">Analitik</h1>
        <p className="text-xs text-slate-500">
          Pantau bocor halus dan tren tabungan nikahmu
        </p>
      </header>

      {/* Month Switcher */}
      <div className="flex items-center justify-between rounded-2xl border border-slate-200/80 bg-white px-3 py-2">
        <button
          type="button"
          onClick={() => setMonth((m) => shiftMonthKey(m, -1))}
          className="rounded-xl p-1.5 text-slate-500 hover:bg-slate-100"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>
        <p className="text-sm font-bold text-slate-900">
          {formatMonthLabel(month)}
        </p>
        <button
          type="button"
          onClick={() => setMonth((m) => shiftMonthKey(m, 1))}
          className="rounded-xl p-1.5 text-slate-500 hover:bg-slate-100"
        >
          <ChevronRight className="h-5 w-5" />
        </button>
      </div>

      {loading ? (
        <div className="rounded-3xl bg-white p-8 text-center text-xs text-slate-400">
          Memuat analitik...
        </div>
      ) : (
        <>
          {/* Expense Breakdown Donut */}
          <section className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xs">
            <h2 className="text-sm font-bold text-slate-900">
              Distribusi Pengeluaran
            </h2>

            {categories.length === 0 ? (
              <p className="py-8 text-center text-xs text-slate-400">
                Belum ada pengeluaran pada bulan ini.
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
                      stroke="#f1f5f9"
                      strokeWidth="18"
                    />
                    {categories.map((cat, idx) => {
                      const sliceLen =
                        totalExpense > 0
                          ? (cat.total / totalExpense) * circumference
                          : 0;
                      const dashArray = `${sliceLen} ${circumference - sliceLen}`;
                      const dashOffset = -accumulatedOffset;
                      accumulatedOffset += sliceLen;
                      return (
                        <circle
                          key={cat.category}
                          cx="70"
                          cy="70"
                          r={radius}
                          fill="transparent"
                          stroke={DONUT_COLORS[idx % DONUT_COLORS.length]}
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
                    <p className="text-xs font-extrabold text-slate-900 tabular-nums">
                      {formatShortRupiah(totalExpense)}
                    </p>
                  </div>
                </div>

                <div className="w-full space-y-2">
                  {categories.map((cat, idx) => (
                    <div
                      key={cat.category}
                      className="flex items-center justify-between text-xs"
                    >
                      <div className="flex items-center gap-2">
                        <span
                          className="h-2.5 w-2.5 rounded-full"
                          style={{
                            backgroundColor:
                              DONUT_COLORS[idx % DONUT_COLORS.length],
                          }}
                        />
                        <span className="font-medium text-slate-700">
                          {cat.category}
                        </span>
                      </div>
                      <span className="font-bold text-slate-900 tabular-nums">
                        {formatRupiah(cat.total)}{" "}
                        <span className="font-normal text-slate-400">
                          ({cat.percentage}%)
                        </span>
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>

          {/* Bocor Halus: Admin Fee & Top Merchants */}
          <section className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xs">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-amber-500" />
              <h2 className="text-sm font-bold text-slate-900">
                Deteksi Bocor Halus
              </h2>
            </div>

            <div className="mt-3 rounded-2xl bg-amber-50 p-3.5">
              <p className="text-xs text-amber-800">
                Total Biaya Admin Transfer & Top-up bulan ini
              </p>
              <p className="mt-1 text-lg font-extrabold text-amber-900 tabular-nums">
                {formatRupiah(summary?.monthFee ?? 0)}
              </p>
            </div>

            <div className="mt-4">
              <p className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                <Store className="h-3.5 w-3.5" />
                Top 3 Tujuan / Merchant Pengeluaran
              </p>
              {summary && summary.topMerchants.length > 0 ? (
                <div className="mt-2 space-y-2">
                  {summary.topMerchants.map((m, idx) => (
                    <div
                      key={m.counterparty}
                      className="flex items-center justify-between rounded-2xl bg-slate-50 px-3.5 py-2.5 text-xs"
                    >
                      <span className="font-semibold text-slate-800">
                        {idx + 1}. {m.counterparty}{" "}
                        <span className="font-normal text-slate-400">
                          ({m.count}x)
                        </span>
                      </span>
                      <span className="font-bold text-slate-900 tabular-nums">
                        {formatRupiah(m.total)}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="mt-2 text-xs text-slate-400">
                  Belum ada data merchant bulan ini.
                </p>
              )}
            </div>
          </section>

          {/* 6 Months Trend */}
          <section className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900">
                Tren 6 Bulan Terakhir
              </h2>
              <div className="flex items-center gap-3 text-[11px] font-medium">
                <span className="flex items-center gap-1 text-emerald-700">
                  <span className="h-2 w-2 rounded-full bg-emerald-500" />
                  Tabungan
                </span>
                <span className="flex items-center gap-1 text-rose-600">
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
                        title={`Tabungan: ${formatRupiah(item.saving)}`}
                        className="w-3 rounded-t-md bg-emerald-500 transition-all"
                        style={{
                          height: `${Math.max(savingHeight, item.saving > 0 ? 6 : 2)}%`,
                        }}
                      />
                      <div
                        title={`Keluar: ${formatRupiah(item.expense)}`}
                        className="w-3 rounded-t-md bg-rose-400 transition-all"
                        style={{
                          height: `${Math.max(expenseHeight, item.expense > 0 ? 6 : 2)}%`,
                        }}
                      />
                    </div>
                    <span className="text-[11px] font-medium text-slate-500">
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
