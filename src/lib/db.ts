import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { randomUUID } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { isIsoInPeriod } from "./period";
import {
  DEFAULT_WEDDING_MILESTONES,
  type MerchantRule,
  type PeriodMode,
  type Settings,
  type StorageMode,
  type Transaction,
  type TransactionSource,
  type TransactionSubType,
  type TransactionType,
  type WeddingMilestone,
} from "./types";

interface LocalDbSchema {
  settings: Settings;
  transactions: Transaction[];
  merchant_rules: MerchantRule[];
}

export interface ListTransactionsFilter {
  month?: string; // YYYY-MM in Asia/Jakarta
  startIso?: string;
  endIso?: string;
  type?: TransactionType | "all";
  search?: string;
}

export interface CreateTransactionInput {
  occurred_at: string;
  type: TransactionType;
  sub_type: TransactionSubType;
  amount: number;
  fee?: number;
  total_amount?: number;
  counterparty: string;
  bank_info?: string;
  category: string;
  note?: string;
  reference_no?: string | null;
  source: TransactionSource;
}

export interface UpdateTransactionInput {
  type?: TransactionType;
  category?: string;
  counterparty?: string;
  note?: string;
  amount?: number;
  fee?: number;
  total_amount?: number;
  occurred_at?: string;
}

const DEFAULT_SETTINGS: Settings = {
  id: 1,
  wedding_target: 50_000_000,
  monthly_saving_target: 2_000_000,
  default_salary: 5_000_000,
  payday_day: 25,
  saving_keywords: ["superbank", "tabungan nikah", "deposito"],
  auto_saving_enabled: true,
  period_mode: "calendar",
  category_budgets: {},
  wedding_milestones: DEFAULT_WEDDING_MILESTONES,
  last_synced_at: null,
};

const LOCAL_DB_PATH = path.join(process.cwd(), "data", "local-db.json");

let cachedSupabase: SupabaseClient | null = null;

export function getStorageMode(): StorageMode {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  return url && key ? "supabase" : "local";
}

function getSupabase(): SupabaseClient {
  if (!cachedSupabase) {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL!.trim();
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY!.trim();
    cachedSupabase = createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return cachedSupabase;
}

function normalizeBudgets(raw: unknown): Record<string, number> {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  const result: Record<string, number> = {};
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    const num = Number(v);
    if (k.trim() && Number.isFinite(num) && num >= 0) {
      result[k] = Math.round(num);
    }
  }
  return result;
}

function normalizeMilestones(raw: unknown): WeddingMilestone[] {
  if (!Array.isArray(raw)) return DEFAULT_WEDDING_MILESTONES;
  const cleaned: WeddingMilestone[] = [];
  for (let i = 0; i < raw.length; i += 1) {
    const item = raw[i] as Partial<WeddingMilestone> | null;
    if (!item || typeof item !== "object") continue;
    const name = String(item.name ?? "").trim();
    const target = Math.max(0, Math.round(Number(item.target ?? 0)));
    if (!name) continue;
    cleaned.push({
      id: String(item.id ?? `pos-${i + 1}`).trim() || `pos-${i + 1}`,
      name,
      target,
    });
  }
  return cleaned;
}

function normalizeSettings(row: Partial<Settings> | null | undefined): Settings {
  const periodMode: PeriodMode =
    row?.period_mode === "payday" ? "payday" : "calendar";

  return {
    id: 1,
    wedding_target: Number(row?.wedding_target ?? DEFAULT_SETTINGS.wedding_target),
    monthly_saving_target: Number(
      row?.monthly_saving_target ?? DEFAULT_SETTINGS.monthly_saving_target
    ),
    default_salary: Number(row?.default_salary ?? DEFAULT_SETTINGS.default_salary),
    payday_day: Number(row?.payday_day ?? DEFAULT_SETTINGS.payday_day),
    saving_keywords: Array.isArray(row?.saving_keywords)
      ? row.saving_keywords
      : DEFAULT_SETTINGS.saving_keywords,
    auto_saving_enabled:
      typeof row?.auto_saving_enabled === "boolean"
        ? row.auto_saving_enabled
        : DEFAULT_SETTINGS.auto_saving_enabled,
    period_mode: periodMode,
    category_budgets: normalizeBudgets(row?.category_budgets),
    wedding_milestones:
      row?.wedding_milestones !== undefined
        ? normalizeMilestones(row.wedding_milestones)
        : DEFAULT_SETTINGS.wedding_milestones,
    last_synced_at: row?.last_synced_at ?? null,
  };
}

function readLocalDb(): LocalDbSchema {
  if (!existsSync(LOCAL_DB_PATH)) {
    const initial: LocalDbSchema = {
      settings: { ...DEFAULT_SETTINGS },
      transactions: [],
      merchant_rules: [],
    };
    writeLocalDb(initial);
    return initial;
  }

  try {
    const raw = readFileSync(LOCAL_DB_PATH, "utf-8");
    const parsed = JSON.parse(raw) as Partial<LocalDbSchema>;
    return {
      settings: normalizeSettings(parsed.settings),
      transactions: Array.isArray(parsed.transactions) ? parsed.transactions : [],
      merchant_rules: Array.isArray(parsed.merchant_rules)
        ? parsed.merchant_rules
        : [],
    };
  } catch {
    return {
      settings: { ...DEFAULT_SETTINGS },
      transactions: [],
      merchant_rules: [],
    };
  }
}

function writeLocalDb(data: LocalDbSchema): void {
  const dir = path.dirname(LOCAL_DB_PATH);
  if (!existsSync(dir)) {
    mkdirSync(dir, { recursive: true });
  }
  writeFileSync(LOCAL_DB_PATH, JSON.stringify(data, null, 2), "utf-8");
}

export function toJakartaMonthKey(isoDate: string): string {
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) {
    return "";
  }
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
  }).formatToParts(d);
  const year = parts.find((p) => p.type === "year")?.value ?? "";
  const month = parts.find((p) => p.type === "month")?.value ?? "";
  return `${year}-${month}`;
}

export function getCurrentJakartaMonthKey(): string {
  return toJakartaMonthKey(new Date().toISOString());
}

export async function getSettings(): Promise<Settings> {
  if (getStorageMode() === "local") {
    return readLocalDb().settings;
  }

  const supabase = getSupabase();
  const { data, error } = await supabase
    .from("settings")
    .select("*")
    .eq("id", 1)
    .maybeSingle();

  if (error) {
    throw new Error(`Gagal membaca settings Supabase: ${error.message}`);
  }

  if (!data) {
    const v1Fallback = {
      id: 1,
      wedding_target: DEFAULT_SETTINGS.wedding_target,
      monthly_saving_target: DEFAULT_SETTINGS.monthly_saving_target,
      default_salary: DEFAULT_SETTINGS.default_salary,
      payday_day: DEFAULT_SETTINGS.payday_day,
      saving_keywords: DEFAULT_SETTINGS.saving_keywords,
      last_synced_at: null,
    };

    const { data: inserted, error: insertError } = await supabase
      .from("settings")
      .upsert(DEFAULT_SETTINGS, { onConflict: "id" })
      .select("*")
      .single();

    if (insertError) {
      if (
        insertError.message.includes("column") ||
        insertError.message.includes("schema cache")
      ) {
        const { data: v1Row, error: v1Err } = await supabase
          .from("settings")
          .upsert(v1Fallback, { onConflict: "id" })
          .select("*")
          .single();
        if (v1Err) {
          throw new Error(`Gagal inisialisasi settings Supabase: ${v1Err.message}`);
        }
        return normalizeSettings(v1Row);
      }
      throw new Error(
        `Gagal inisialisasi settings Supabase: ${insertError.message}`
      );
    }
    return normalizeSettings(inserted);
  }

  return normalizeSettings(data);
}

export async function updateSettings(
  patch: Partial<Omit<Settings, "id">>
): Promise<Settings> {
  if (getStorageMode() === "local") {
    const db = readLocalDb();
    const updated = normalizeSettings({
      ...db.settings,
      ...patch,
      id: 1,
    });
    db.settings = updated;
    writeLocalDb(db);
    return updated;
  }

  const current = await getSettings();
  const nextSettings = normalizeSettings({
    ...current,
    ...patch,
    id: 1,
  });

  const supabase = getSupabase();
  const { data, error } = await supabase
    .from("settings")
    .upsert(nextSettings, { onConflict: "id" })
    .select("*")
    .single();

  if (error) {
    // Fallback if user hasn't executed supabase/migration_v2.sql yet
    if (
      error.message.includes("column") ||
      error.message.includes("schema cache")
    ) {
      const v1Payload = {
        id: 1,
        wedding_target: nextSettings.wedding_target,
        monthly_saving_target: nextSettings.monthly_saving_target,
        default_salary: nextSettings.default_salary,
        payday_day: nextSettings.payday_day,
        saving_keywords: nextSettings.saving_keywords,
        last_synced_at: nextSettings.last_synced_at,
      };
      const { data: v1Data, error: v1Error } = await supabase
        .from("settings")
        .upsert(v1Payload, { onConflict: "id" })
        .select("*")
        .single();
      if (v1Error) {
        throw new Error(
          `Gagal memperbarui settings Supabase: ${v1Error.message}`
        );
      }
      return normalizeSettings({
        ...v1Data,
        auto_saving_enabled: nextSettings.auto_saving_enabled,
        period_mode: nextSettings.period_mode,
        category_budgets: nextSettings.category_budgets,
        wedding_milestones: nextSettings.wedding_milestones,
      });
    }
    throw new Error(`Gagal memperbarui settings Supabase: ${error.message}`);
  }

  return normalizeSettings(data);
}

export async function listTransactions(
  filter: ListTransactionsFilter = {}
): Promise<Transaction[]> {
  let items: Transaction[];

  if (getStorageMode() === "local") {
    items = [...readLocalDb().transactions];
  } else {
    const supabase = getSupabase();
    let query = supabase
      .from("transactions")
      .select("*")
      .order("occurred_at", { ascending: false });

    if (filter.type && filter.type !== "all") {
      query = query.eq("type", filter.type);
    }

    const { data, error } = await query;
    if (error) {
      throw new Error(`Gagal membaca transaksi Supabase: ${error.message}`);
    }
    items = (data ?? []).map((row) => ({
      ...row,
      amount: Number(row.amount),
      fee: Number(row.fee ?? 0),
      total_amount: Number(row.total_amount),
      bank_info: row.bank_info ?? "",
      note: row.note ?? "",
    }));
  }

  items.sort(
    (a, b) =>
      new Date(b.occurred_at).getTime() - new Date(a.occurred_at).getTime()
  );

  if (filter.type && filter.type !== "all") {
    items = items.filter((item) => item.type === filter.type);
  }

  if (filter.startIso && filter.endIso) {
    items = items.filter((item) =>
      isIsoInPeriod(item.occurred_at, filter.startIso!, filter.endIso!)
    );
  } else if (filter.month) {
    items = items.filter(
      (item) => toJakartaMonthKey(item.occurred_at) === filter.month
    );
  }

  if (filter.search && filter.search.trim()) {
    const q = filter.search.trim().toLowerCase();
    items = items.filter(
      (item) =>
        item.counterparty.toLowerCase().includes(q) ||
        item.bank_info.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.note.toLowerCase().includes(q) ||
        (item.reference_no ?? "").toLowerCase().includes(q)
    );
  }

  return items;
}

export async function insertTransaction(
  input: CreateTransactionInput
): Promise<Transaction> {
  const fee = Math.max(0, Math.round(input.fee ?? 0));
  const amount = Math.max(0, Math.round(input.amount));
  const totalAmount =
    input.total_amount !== undefined
      ? Math.max(0, Math.round(input.total_amount))
      : amount + fee;

  if (getStorageMode() === "local") {
    const db = readLocalDb();
    if (input.reference_no) {
      const existing = db.transactions.find(
        (tx) => tx.reference_no === input.reference_no
      );
      if (existing) {
        return existing;
      }
    }

    const record: Transaction = {
      id: randomUUID(),
      occurred_at: input.occurred_at,
      type: input.type,
      sub_type: input.sub_type,
      amount,
      fee,
      total_amount: totalAmount,
      counterparty: input.counterparty.trim(),
      bank_info: (input.bank_info ?? "").trim(),
      category: input.category.trim() || "Lainnya",
      note: (input.note ?? "").trim(),
      reference_no: input.reference_no ?? null,
      source: input.source,
      created_at: new Date().toISOString(),
    };

    db.transactions.push(record);
    writeLocalDb(db);
    return record;
  }

  const supabase = getSupabase();
  const payload = {
    occurred_at: input.occurred_at,
    type: input.type,
    sub_type: input.sub_type,
    amount,
    fee,
    total_amount: totalAmount,
    counterparty: input.counterparty.trim(),
    bank_info: (input.bank_info ?? "").trim(),
    category: input.category.trim() || "Lainnya",
    note: (input.note ?? "").trim(),
    reference_no: input.reference_no ?? null,
    source: input.source,
  };

  const { data, error } = await supabase
    .from("transactions")
    .insert(payload)
    .select("*")
    .single();

  if (error) {
    throw new Error(`Gagal menyimpan transaksi Supabase: ${error.message}`);
  }

  return {
    ...data,
    amount: Number(data.amount),
    fee: Number(data.fee ?? 0),
    total_amount: Number(data.total_amount),
  };
}

export async function insertTransactionsIgnoreDuplicates(
  inputs: CreateTransactionInput[]
): Promise<{
  inserted: number;
  skippedDuplicate: number;
  insertedTransactions: Transaction[];
}> {
  if (inputs.length === 0) {
    return { inserted: 0, skippedDuplicate: 0, insertedTransactions: [] };
  }

  if (getStorageMode() === "local") {
    const db = readLocalDb();
    const existingRefs = new Set(
      db.transactions.map((t) => t.reference_no).filter(Boolean)
    );
    const insertedTransactions: Transaction[] = [];
    let skippedDuplicate = 0;

    for (const input of inputs) {
      if (input.reference_no && existingRefs.has(input.reference_no)) {
        skippedDuplicate += 1;
        continue;
      }

      const fee = Math.max(0, Math.round(input.fee ?? 0));
      const amount = Math.max(0, Math.round(input.amount));
      const totalAmount =
        input.total_amount !== undefined
          ? Math.max(0, Math.round(input.total_amount))
          : amount + fee;

      const record: Transaction = {
        id: randomUUID(),
        occurred_at: input.occurred_at,
        type: input.type,
        sub_type: input.sub_type,
        amount,
        fee,
        total_amount: totalAmount,
        counterparty: input.counterparty.trim(),
        bank_info: (input.bank_info ?? "").trim(),
        category: input.category.trim() || "Lainnya",
        note: (input.note ?? "").trim(),
        reference_no: input.reference_no ?? null,
        source: input.source,
        created_at: new Date().toISOString(),
      };

      db.transactions.push(record);
      insertedTransactions.push(record);
      if (input.reference_no) {
        existingRefs.add(input.reference_no);
      }
    }

    if (insertedTransactions.length > 0) {
      writeLocalDb(db);
    }
    return {
      inserted: insertedTransactions.length,
      skippedDuplicate,
      insertedTransactions,
    };
  }

  const supabase = getSupabase();
  const refs = inputs
    .map((i) => i.reference_no)
    .filter((r): r is string => Boolean(r));

  let existingRefs = new Set<string>();
  if (refs.length > 0) {
    const { data, error } = await supabase
      .from("transactions")
      .select("reference_no")
      .in("reference_no", refs);
    if (error) {
      throw new Error(`Gagal cek duplikasi transaksi: ${error.message}`);
    }
    existingRefs = new Set(
      (data ?? []).map((row) => row.reference_no).filter(Boolean)
    );
  }

  const toInsert = [];
  let skippedDuplicate = 0;

  for (const input of inputs) {
    if (input.reference_no && existingRefs.has(input.reference_no)) {
      skippedDuplicate += 1;
      continue;
    }
    if (input.reference_no) {
      existingRefs.add(input.reference_no);
    }

    const fee = Math.max(0, Math.round(input.fee ?? 0));
    const amount = Math.max(0, Math.round(input.amount));
    const totalAmount =
      input.total_amount !== undefined
        ? Math.max(0, Math.round(input.total_amount))
        : amount + fee;

    toInsert.push({
      occurred_at: input.occurred_at,
      type: input.type,
      sub_type: input.sub_type,
      amount,
      fee,
      total_amount: totalAmount,
      counterparty: input.counterparty.trim(),
      bank_info: (input.bank_info ?? "").trim(),
      category: input.category.trim() || "Lainnya",
      note: (input.note ?? "").trim(),
      reference_no: input.reference_no ?? null,
      source: input.source,
    });
  }

  if (toInsert.length === 0) {
    return { inserted: 0, skippedDuplicate, insertedTransactions: [] };
  }

  const { data: insertedRows, error: upsertError } = await supabase
    .from("transactions")
    .upsert(toInsert, { onConflict: "reference_no", ignoreDuplicates: true })
    .select("*");

  if (upsertError) {
    throw new Error(`Gagal simpan batch transaksi: ${upsertError.message}`);
  }

  const normalized: Transaction[] = (insertedRows ?? []).map((row) => ({
    ...row,
    amount: Number(row.amount),
    fee: Number(row.fee ?? 0),
    total_amount: Number(row.total_amount),
    bank_info: row.bank_info ?? "",
    note: row.note ?? "",
  }));

  return {
    inserted: normalized.length,
    skippedDuplicate,
    insertedTransactions: normalized,
  };
}

export async function updateTransaction(
  id: string,
  patch: UpdateTransactionInput
): Promise<Transaction | null> {
  if (getStorageMode() === "local") {
    const db = readLocalDb();
    const index = db.transactions.findIndex((tx) => tx.id === id);
    if (index === -1) {
      return null;
    }
    const existing = db.transactions[index];
    const nextAmount =
      patch.amount !== undefined
        ? Math.max(0, Math.round(patch.amount))
        : existing.amount;
    const nextFee =
      patch.fee !== undefined ? Math.max(0, Math.round(patch.fee)) : existing.fee;
    const nextTotal =
      patch.total_amount !== undefined
        ? Math.max(0, Math.round(patch.total_amount))
        : nextAmount + nextFee;

    const updated: Transaction = {
      ...existing,
      ...patch,
      amount: nextAmount,
      fee: nextFee,
      total_amount: nextTotal,
    };
    db.transactions[index] = updated;
    writeLocalDb(db);
    return updated;
  }

  const supabase = getSupabase();
  const { data: existing, error: fetchError } = await supabase
    .from("transactions")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (fetchError) {
    throw new Error(`Gagal membaca transaksi: ${fetchError.message}`);
  }
  if (!existing) {
    return null;
  }

  const nextAmount =
    patch.amount !== undefined
      ? Math.max(0, Math.round(patch.amount))
      : Number(existing.amount);
  const nextFee =
    patch.fee !== undefined
      ? Math.max(0, Math.round(patch.fee))
      : Number(existing.fee ?? 0);
  const nextTotal =
    patch.total_amount !== undefined
      ? Math.max(0, Math.round(patch.total_amount))
      : nextAmount + nextFee;

  const { data, error } = await supabase
    .from("transactions")
    .update({
      ...patch,
      amount: nextAmount,
      fee: nextFee,
      total_amount: nextTotal,
    })
    .eq("id", id)
    .select("*")
    .single();

  if (error) {
    throw new Error(`Gagal update transaksi: ${error.message}`);
  }

  return {
    ...data,
    amount: Number(data.amount),
    fee: Number(data.fee ?? 0),
    total_amount: Number(data.total_amount),
  };
}

export async function deleteTransaction(id: string): Promise<boolean> {
  if (getStorageMode() === "local") {
    const db = readLocalDb();
    const before = db.transactions.length;
    db.transactions = db.transactions.filter((tx) => tx.id !== id);
    if (db.transactions.length === before) {
      return false;
    }
    writeLocalDb(db);
    return true;
  }

  const supabase = getSupabase();
  const { error } = await supabase.from("transactions").delete().eq("id", id);
  if (error) {
    throw new Error(`Gagal hapus transaksi: ${error.message}`);
  }
  return true;
}

export async function getMerchantRules(): Promise<MerchantRule[]> {
  if (getStorageMode() === "local") {
    return readLocalDb().merchant_rules;
  }

  const supabase = getSupabase();
  const { data, error } = await supabase.from("merchant_rules").select("*");
  if (error) {
    throw new Error(`Gagal membaca merchant_rules: ${error.message}`);
  }
  return (data ?? []) as MerchantRule[];
}

export async function upsertMerchantRule(input: {
  keyword: string;
  category: string;
  type: "expense" | "saving";
}): Promise<MerchantRule> {
  const normalizedKeyword = input.keyword.trim().toLowerCase();

  if (getStorageMode() === "local") {
    const db = readLocalDb();
    const existingIndex = db.merchant_rules.findIndex(
      (r) => r.keyword.toLowerCase() === normalizedKeyword
    );
    if (existingIndex >= 0) {
      db.merchant_rules[existingIndex] = {
        ...db.merchant_rules[existingIndex],
        category: input.category,
        type: input.type,
      };
      writeLocalDb(db);
      return db.merchant_rules[existingIndex];
    }

    const rule: MerchantRule = {
      id: randomUUID(),
      keyword: normalizedKeyword,
      category: input.category,
      type: input.type,
    };
    db.merchant_rules.push(rule);
    writeLocalDb(db);
    return rule;
  }

  const supabase = getSupabase();
  const { data, error } = await supabase
    .from("merchant_rules")
    .upsert(
      {
        keyword: normalizedKeyword,
        category: input.category,
        type: input.type,
      },
      { onConflict: "keyword" }
    )
    .select("*")
    .single();

  if (error) {
    throw new Error(`Gagal menyimpan merchant_rule: ${error.message}`);
  }
  return data as MerchantRule;
}

export async function deleteMerchantRule(id: string): Promise<boolean> {
  if (getStorageMode() === "local") {
    const db = readLocalDb();
    const before = db.merchant_rules.length;
    db.merchant_rules = db.merchant_rules.filter((r) => r.id !== id);
    if (db.merchant_rules.length === before) return false;
    writeLocalDb(db);
    return true;
  }

  const supabase = getSupabase();
  const { error } = await supabase.from("merchant_rules").delete().eq("id", id);
  if (error) {
    throw new Error(`Gagal menghapus merchant_rule: ${error.message}`);
  }
  return true;
}
