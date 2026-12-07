import { isPinEnabled } from "./auth";
import {
  getMerchantRules,
  getSettings,
  getStorageMode,
  listTransactions,
} from "./db";
import { isImapConfigured } from "./imap-sync";
import {
  getActivePeriodMonthKey,
  getDaysUntilNextPayday,
  getPeriodBounds,
  isIsoInPeriod,
} from "./period";
import type {
  CategoryBreakdownItem,
  DashboardSummary,
  MonthlyTrendItem,
  PeriodMode,
  TopMerchantItem,
  WeddingMilestoneStatus,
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
  requestedMonth?: string,
  requestedMode?: PeriodMode
): Promise<DashboardSummary> {
  const [settings, allTransactions, merchantRules] = await Promise.all([
    getSettings(),
    listTransactions(),
    getMerchantRules(),
  ]);

  const periodMode: PeriodMode = requestedMode ?? settings.period_mode;
  const month =
    requestedMonth && /^\d{4}-\d{2}$/.test(requestedMonth)
      ? requestedMonth
      : getActivePeriodMonthKey(periodMode, settings.payday_day);

  const activeBounds = getPeriodBounds(month, periodMode, settings.payday_day);

  let totalSavingAllTime = 0;
  let monthIncome = 0;
  let monthExpense = 0;
  let monthSaving = 0;
  let monthFee = 0;

  const categoryTotals = new Map<string, { total: number; count: number }>();
  const merchantTotals = new Map<string, { total: number; count: number }>();

  const trendMonths = getPreviousMonths(month, 6);
  const trendBounds = trendMonths.map((m) => ({
    month: m,
    bounds: getPeriodBounds(m, periodMode, settings.payday_day),
  }));
  const trendMap = new Map<
    string,
    { income: number; expense: number; saving: number }
  >();
  for (const m of trendMonths) {
    trendMap.set(m, { income: 0, expense: 0, saving: 0 });
  }

  for (const tx of allTransactions) {
    if (tx.type === "saving") {
      totalSavingAllTime += tx.amount;
    }

    for (const tb of trendBounds) {
      if (isIsoInPeriod(tx.occurred_at, tb.bounds.startIso, tb.bounds.endIso)) {
        const bucket = trendMap.get(tb.month)!;
        if (tx.type === "income") bucket.income += tx.amount;
        if (tx.type === "expense") bucket.expense += tx.total_amount;
        if (tx.type === "saving") bucket.saving += tx.amount;
        break;
      }
    }

    if (
      !isIsoInPeriod(tx.occurred_at, activeBounds.startIso, activeBounds.endIso)
    ) {
      continue;
    }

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

  // Waterfall milestone allocation from cumulative savings
  let remainingPool = totalSavingAllTime;
  const weddingMilestones: WeddingMilestoneStatus[] =
    settings.wedding_milestones.map((m) => {
      const target = Math.max(0, m.target);
      const allocated = target > 0 ? Math.min(remainingPool, target) : 0;
      remainingPool = Math.max(0, remainingPool - allocated);
      const completed = target > 0 && allocated >= target;
      const progressPercent =
        target > 0 ? Math.round((allocated / target) * 1000) / 10 : 0;
      return {
        ...m,
        allocated,
        completed,
        progressPercent,
      };
    });
  const completedMilestonesCount = weddingMilestones.filter(
    (m) => m.completed
  ).length;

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

  const remainingGoal = Math.max(
    0,
    settings.wedding_target - totalSavingAllTime
  );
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
  const daysUntilPayday = getDaysUntilNextPayday(settings.payday_day);
  const dailySafeToSpend = Math.floor(safeRemaining / daysUntilPayday);

  // Merge categories with configured budgets so budgeted categories with 0 spend still show up
  const allCategoryNames = new Set<string>(categoryTotals.keys());
  for (const [cat, limit] of Object.entries(settings.category_budgets)) {
    if (limit > 0) allCategoryNames.add(cat);
  }

  const categoryBreakdown: CategoryBreakdownItem[] = Array.from(
    allCategoryNames
  )
    .map((category) => {
      const stats = categoryTotals.get(category) ?? { total: 0, count: 0 };
      const budget = settings.category_budgets[category] ?? 0;
      return {
        category,
        total: stats.total,
        count: stats.count,
        percentage:
          monthExpense > 0
            ? Math.round((stats.total / monthExpense) * 1000) / 10
            : 0,
        budget,
        budgetPercent:
          budget > 0 ? Math.round((stats.total / budget) * 1000) / 10 : null,
      };
    })
    .sort((a, b) => b.total - a.total || b.budget - a.budget);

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
    periodMode,
    periodLabel: activeBounds.label,
    periodStart: activeBounds.startIso,
    periodEnd: activeBounds.endIso,
    daysUntilPayday,
    dailySafeToSpend,
    storageMode: getStorageMode(),
    imapConfigured: isImapConfigured(),
    pinEnabled: isPinEnabled(),
    settings,
    totalSavingAllTime,
    weddingProgressPercent,
    estimatedMonthsToGoal,
    estimatedGoalDateLabel,
    weddingMilestones,
    completedMilestonesCount,
    monthIncome,
    monthExpense,
    monthSaving,
    monthFee,
    safeRemaining,
    categoryBreakdown,
    monthlyTrends,
    topMerchants,
    recentTransactions,
    merchantRulesCount: merchantRules.length,
  };
}
