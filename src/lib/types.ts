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

export interface Settings {
  id: number;
  wedding_target: number;
  monthly_saving_target: number;
  default_salary: number;
  payday_day: number;
  saving_keywords: string[];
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
  storageMode: StorageMode;
  imapConfigured: boolean;
  pinEnabled: boolean;
  settings: Settings;
  totalSavingAllTime: number;
  weddingProgressPercent: number;
  estimatedMonthsToGoal: number | null;
  estimatedGoalDateLabel: string | null;
  monthIncome: number;
  monthExpense: number;
  monthSaving: number;
  monthFee: number;
  safeRemaining: number;
  categoryBreakdown: CategoryBreakdownItem[];
  monthlyTrends: MonthlyTrendItem[];
  topMerchants: TopMerchantItem[];
  recentTransactions: Transaction[];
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
