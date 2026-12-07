export type TransactionType = "income" | "expense" | "saving";

export type TransactionSubType =
  | "qris"
  | "bi_fast"
  | "transfer"
  | "topup"
  | "salary"
  | "manual";

export type TransactionSource = "email_mandiri" | "manual";

export type StorageMode = "supabase" | "local";

export type PeriodMode = "calendar" | "payday";

export interface WeddingMilestone {
  id: string;
  name: string;
  target: number;
}

export interface WeddingMilestoneStatus extends WeddingMilestone {
  allocated: number;
  completed: boolean;
  progressPercent: number;
}

export interface Settings {
  id: number;
  wedding_target: number;
  monthly_saving_target: number;
  default_salary: number;
  payday_day: number;
  saving_keywords: string[];
  auto_saving_enabled: boolean;
  period_mode: PeriodMode;
  category_budgets: Record<string, number>;
  wedding_milestones: WeddingMilestone[];
  last_synced_at: string | null;
}

export interface Transaction {
  id: string;
  occurred_at: string;
  type: TransactionType;
  sub_type: TransactionSubType;
  amount: number;
  fee: number;
  total_amount: number;
  counterparty: string;
  bank_info: string;
  category: string;
  note: string;
  reference_no: string | null;
  source: TransactionSource;
  created_at: string;
}

export interface MerchantRule {
  id: string;
  keyword: string;
  category: string;
  type: "expense" | "saving";
}

export type ParsedMandiriEmail =
  | {
      ok: true;
      data: {
        occurred_at: string;
        type: "expense" | "saving";
        sub_type: "qris" | "bi_fast" | "transfer" | "topup";
        amount: number;
        fee: number;
        total_amount: number;
        counterparty: string;
        bank_info: string;
        category: string;
        note: string;
        reference_no: string;
      };
    }
  | {
      ok: false;
      reason: "failed_transaction" | "unrecognized_format";
      message: string;
    };

export interface SyncResult {
  ok: boolean;
  configured: boolean;
  scanned: number;
  parsed: number;
  inserted: number;
  skippedFailed: number;
  skippedDuplicate: number;
  skippedUnrecognized: number;
  lastSyncedAt: string | null;
  message: string;
}

export interface CategoryBreakdownItem {
  category: string;
  total: number;
  count: number;
  percentage: number;
  budget: number;
  budgetPercent: number | null;
}

export interface MonthlyTrendItem {
  month: string;
  label: string;
  income: number;
  expense: number;
  saving: number;
}

export interface TopMerchantItem {
  counterparty: string;
  total: number;
  count: number;
}

export interface DashboardSummary {
  month: string;
  periodMode: PeriodMode;
  periodLabel: string;
  periodStart: string;
  periodEnd: string;
  daysUntilPayday: number;
  dailySafeToSpend: number;
  storageMode: StorageMode;
  imapConfigured: boolean;
  pinEnabled: boolean;
  settings: Settings;
  totalSavingAllTime: number;
  weddingProgressPercent: number;
  estimatedMonthsToGoal: number | null;
  estimatedGoalDateLabel: string | null;
  weddingMilestones: WeddingMilestoneStatus[];
  completedMilestonesCount: number;
  monthIncome: number;
  monthExpense: number;
  monthSaving: number;
  monthFee: number;
  safeRemaining: number;
  categoryBreakdown: CategoryBreakdownItem[];
  monthlyTrends: MonthlyTrendItem[];
  topMerchants: TopMerchantItem[];
  recentTransactions: Transaction[];
  merchantRulesCount: number;
}

export const EXPENSE_CATEGORIES = [
  "Makan & Minum",
  "Belanja Harian",
  "Transport",
  "Top-up E-Wallet",
  "Tagihan & Pulsa",
  "Transfer",
  "Lainnya",
] as const;

export const ALL_CATEGORIES = [
  "Tabungan Nikah",
  "Gaji",
  ...EXPENSE_CATEGORIES,
] as const;

export const DEFAULT_WEDDING_MILESTONES: WeddingMilestone[] = [
  { id: "mahar", name: "Mahar & Cincin", target: 8_000_000 },
  { id: "kua", name: "KUA & Administrasi", target: 2_000_000 },
  { id: "catering", name: "Catering", target: 20_000_000 },
  { id: "dekor", name: "Dekorasi & MUA", target: 12_000_000 },
  { id: "cadangan", name: "Dana Cadangan", target: 8_000_000 },
];
