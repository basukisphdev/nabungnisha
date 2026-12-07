import { isPinEnabled } from "./auth";
import {
  getCurrentJakartaMonthKey,
  getSettings,
  getStorageMode,
  listTransactions,
  toJakartaMonthKey,
} from "./db";
import { isImapConfigured } from "./imap-sync";
import type {
  CategoryBreakdownItem,
  DashboardSummary,
  MonthlyTrendItem,
  TopMerchantItem,
} from "./types";

function getPreviousMonths(baseMonth: string, count: number): string[] {
  const [yStr, mStr] = baseMonth.split("-");
  const baseYear = Number.parseInt(yStr, 10);
  const baseMonthNum = Number.parseInt(mStr, 10);
  const months: string[] = [];

  for (let i = count - 1; i >= 0; i -= 1) {
    const d = new Date(Date.UTC(baseYear, baseMonthNum - 1 - i, 1));
    const y = d.getUTCFullYear();
    const m = String(d.getUTCMonth() + 1).padStart(2, "0");
    months.push(`${y}-${m}`);
  }
  return months;
}

function formatShortMonthLabel(monthKey: string): string {
  const [yStr, mStr] = monthKey.split("-");
  const d = new Date(
    Date.UTC(Number.parseInt(yStr, 10), Number.parseInt(mStr, 10) - 1, 1)
  );
  return new Intl.DateTimeFormat("id-ID", {
    month: "short",
    timeZone: "UTC",
  }).format(d);
}

function formatGoalDate(monthsNeeded: number): string {
  const now = new Date();
  const target = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + monthsNeeded, 1)
  );
  return new Intl.DateTimeFormat("id-ID", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(target);
}

export async function buildDashboardSummary(
  requestedMonth?: string
): Promise<DashboardSummary> {
  const month =
    requestedMonth && /^\d{4}-\d{2}$/.test(requestedMonth)
      ? requestedMonth
      : getCurrentJakartaMonthKey();

  const [settings, allTransactions] = await Promise.all([
    getSettings(),
    listTransactions(),
  ]);

  let totalSavingAllTime = 0;
  let monthIncome = 0;
  let monthExpense = 0;
  let monthSaving = 0;
  let monthFee = 0;

  const categoryTotals = new Map<string, { total: number; count: number }>();
  const merchantTotals = new Map<string, { total: number; count: number }>();
  const trendMap = new Map<
    string,
    { income: number; expense: number; saving: number }
  >();

  const trendMonths = getPreviousMonths(month, 6);
  for (const m of trendMonths) {
    trendMap.set(m, { income: 0, expense: 0, saving: 0 });
  }

  for (const tx of allTransactions) {
    const txMonth = toJakartaMonthKey(tx.occurred_at);

    if (tx.type === "saving") {
      totalSavingAllTime += tx.amount;
    }

    const trendBucket = trendMap.get(txMonth);
    if (trendBucket) {
      if (tx.type === "income") trendBucket.income += tx.amount;
      if (tx.type === "expense") trendBucket.expense += tx.total_amount;
      if (tx.type === "saving") trendBucket.saving += tx.amount;
    }

    if (txMonth !== month) continue;

    if (tx.type === "income") {
      monthIncome += tx.amount;
    } else if (tx.type === "saving") {
      monthSaving += tx.amount;
      monthFee += tx.fee;
    } else {
      monthExpense += tx.total_amount;
      monthFee += tx.fee;

      const catEntry = categoryTotals.get(tx.category) ?? {
        total: 0,
        count: 0,
      };
      catEntry.total += tx.total_amount;
      catEntry.count += 1;
      categoryTotals.set(tx.category, catEntry);

      const merchantName = tx.counterparty || "Lainnya";
      const merchEntry = merchantTotals.get(merchantName) ?? {
        total: 0,
        count: 0,
      };
      merchEntry.total += tx.total_amount;
      merchEntry.count += 1;
      merchantTotals.set(merchantName, merchEntry);
    }
  }

  const weddingTarget = Math.max(1, settings.wedding_target);
  const weddingProgressPercent = Math.min(
    100,
    Math.round((totalSavingAllTime / weddingTarget) * 1000) / 10
  );

  // Hitung rata-rata tabungan bulanan (dari bulan-bulan yg ada tabungan, fallback ke target bulanan)
  const activeSavingMonths = Array.from(trendMap.values()).filter(
    (v) => v.saving > 0
  );
  const avgMonthlySaving =
    activeSavingMonths.length > 0
      ? Math.round(
          activeSavingMonths.reduce((sum, item) => sum + item.saving, 0) /
            activeSavingMonths.length
        )
      : settings.monthly_saving_target;

  const remainingGoal = Math.max(0, settings.wedding_target - totalSavingAllTime);
  const estimatedMonthsToGoal =
    remainingGoal === 0
      ? 0
      : avgMonthlySaving > 0
        ? Math.ceil(remainingGoal / avgMonthlySaving)
        : null;

  const estimatedGoalDateLabel =
    estimatedMonthsToGoal === null
      ? null
      : estimatedMonthsToGoal === 0
        ? "Target Tercapai!"
        : formatGoalDate(estimatedMonthsToGoal);

  const safeRemaining = monthIncome - monthExpense - monthSaving;

  const categoryBreakdown: CategoryBreakdownItem[] = Array.from(
    categoryTotals.entries()
  )
    .map(([category, stats]) => ({
      category,
      total: stats.total,
      count: stats.count,
      percentage:
        monthExpense > 0
          ? Math.round((stats.total / monthExpense) * 1000) / 10
          : 0,
    }))
    .sort((a, b) => b.total - a.total);

  const topMerchants: TopMerchantItem[] = Array.from(merchantTotals.entries())
    .map(([counterparty, stats]) => ({
      counterparty,
      total: stats.total,
      count: stats.count,
    }))
    .sort((a, b) => b.total - a.total)
    .slice(0, 3);

  const monthlyTrends: MonthlyTrendItem[] = trendMonths.map((m) => {
    const val = trendMap.get(m) ?? { income: 0, expense: 0, saving: 0 };
    return {
      month: m,
      label: formatShortMonthLabel(m),
      ...val,
    };
  });

  const recentTransactions = allTransactions.slice(0, 5);

  return {
    month,
    storageMode: getStorageMode(),
    imapConfigured: isImapConfigured(),
    pinEnabled: isPinEnabled(),
    settings,
    totalSavingAllTime,
    weddingProgressPercent,
    estimatedMonthsToGoal,
    estimatedGoalDateLabel,
    monthIncome,
    monthExpense,
    monthSaving,
    monthFee,
    safeRemaining,
    categoryBreakdown,
    monthlyTrends,
    topMerchants,
    recentTransactions,
  };
}
