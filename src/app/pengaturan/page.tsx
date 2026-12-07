"use client";

import { useEffect, useState } from "react";
import {
  CheckCircle2,
  Database,
  Mail,
  Plus,
  RefreshCw,
  Save,
  Sparkles,
  Trash2,
} from "lucide-react";
import {
  useAppPreferences,
  type ThemePreference,
} from "@/components/AppPreferencesProvider";
import { CurrencyInput } from "@/components/CurrencyInput";
import { formatJakartaDate, formatJakartaTime } from "@/lib/format";
import {
  DEFAULT_WEDDING_MILESTONES,
  EXPENSE_CATEGORIES,
  type MerchantRule,
  type PeriodMode,
  type Settings,
  type StorageMode,
  type SyncResult,
  type WeddingMilestone,
} from "@/lib/types";

export default function PengaturanPage() {
  const { theme, setTheme, hideAmounts, toggleHideAmounts, showToast } =
    useAppPreferences();

  const [weddingTarget, setWeddingTarget] = useState(50_000_000);
  const [monthlySavingTarget, setMonthlySavingTarget] = useState(2_000_000);
  const [defaultSalary, setDefaultSalary] = useState(5_000_000);
  const [paydayDay, setPaydayDay] = useState("25");
  const [periodMode, setPeriodMode] = useState<PeriodMode>("calendar");
  const [autoSavingEnabled, setAutoSavingEnabled] = useState(true);
  const [savingKeywords, setSavingKeywords] = useState(
    "superbank, tabungan nikah, deposito"
  );
  const [categoryBudgets, setCategoryBudgets] = useState<
    Record<string, number>
  >({});
  const [milestones, setMilestones] = useState<WeddingMilestone[]>(
    DEFAULT_WEDDING_MILESTONES
  );
  const [merchantRules, setMerchantRules] = useState<MerchantRule[]>([]);

  const [storageMode, setStorageMode] = useState<StorageMode>("local");
  const [imapConfigured, setImapConfigured] = useState(false);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [syncing, setSyncing] = useState(false);

  useEffect(() => {
    fetch("/api/settings", { cache: "no-store" })
      .then((res) => res.json())
      .then(
        (data: {
          settings: Settings;
          merchantRules?: MerchantRule[];
          storageMode: StorageMode;
          imapConfigured: boolean;
        }) => {
          if (data.settings) {
            setWeddingTarget(data.settings.wedding_target);
            setMonthlySavingTarget(data.settings.monthly_saving_target);
            setDefaultSalary(data.settings.default_salary);
            setPaydayDay(String(data.settings.payday_day));
            setPeriodMode(data.settings.period_mode);
            setAutoSavingEnabled(data.settings.auto_saving_enabled);
            setSavingKeywords(data.settings.saving_keywords.join(", "));
            setCategoryBudgets(data.settings.category_budgets ?? {});
            setMilestones(
              data.settings.wedding_milestones?.length
                ? data.settings.wedding_milestones
                : DEFAULT_WEDDING_MILESTONES
            );
            setLastSyncedAt(data.settings.last_synced_at);
          }
          if (data.merchantRules) setMerchantRules(data.merchantRules);
          setStorageMode(data.storageMode);
          setImapConfigured(data.imapConfigured);
        }
      )
      .finally(() => setLoading(false));
  }, []);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          wedding_target: weddingTarget,
          monthly_saving_target: monthlySavingTarget,
          default_salary: defaultSalary,
          payday_day: Number(paydayDay),
          period_mode: periodMode,
          auto_saving_enabled: autoSavingEnabled,
          saving_keywords: savingKeywords,
          category_budgets: categoryBudgets,
          wedding_milestones: milestones,
        }),
      });
      if (res.ok) {
        showToast("Pengaturan berhasil disimpan!");
      } else {
        showToast("Gagal menyimpan pengaturan.", "error");
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleSyncNow() {
    setSyncing(true);
    try {
      const res = await fetch("/api/sync/mandiri", { method: "POST" });
      const data = (await res.json()) as SyncResult;
      if (data.lastSyncedAt) setLastSyncedAt(data.lastSyncedAt);
      showToast(data.message, data.ok ? "success" : "error");
    } finally {
      setSyncing(false);
    }
  }

  async function handleDeleteRule(id: string) {
    const res = await fetch(`/api/merchant-rules?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setMerchantRules((prev) => prev.filter((r) => r.id !== id));
      showToast("Aturan merchant dihapus.");
    }
  }

  function addMilestone() {
    setMilestones((prev) => [
      ...prev,
      { id: `pos-${Date.now()}`, name: "Pos Baru", target: 5_000_000 },
    ]);
  }

  return (
    <div className="space-y-5 px-4 pt-5">
      <header>
        <h1 className="text-xl font-extrabold text-slate-900 dark:text-slate-100">
          Pengaturan
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Target nikah, siklus gajian, budget, dan tampilan aplikasi
        </p>
      </header>

      {/* Connection Status Cards */}
      <section className="grid grid-cols-2 gap-2.5">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200">
            <Database className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            Database
          </div>
          <p className="mt-1.5 text-xs font-bold text-slate-900 dark:text-slate-100">
            {storageMode === "supabase" ? "Supabase Cloud" : "JSON Lokal"}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
            {storageMode === "supabase"
              ? "Tersambung ke PostgreSQL"
              : "Siap pakai di laptop"}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200">
            <Mail className="h-4 w-4 text-sky-600 dark:text-sky-400" />
            Gmail IMAP
          </div>
          <p className="mt-1.5 text-xs font-bold text-slate-900 dark:text-slate-100">
            {imapConfigured ? "Aktif" : "Belum Diatur"}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
            {lastSyncedAt
              ? `${formatJakartaDate(lastSyncedAt)} ${formatJakartaTime(lastSyncedAt)}`
              : "Atur di .env / Vercel"}
          </p>
        </div>
      </section>

      {/* Appearance & Privacy */}
      <section className="space-y-3 rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
          Tampilan & Privasi
        </h2>

        <div>
          <label className="text-xs font-medium text-slate-600 dark:text-slate-400">
            Tema Layar
          </label>
          <div className="mt-1.5 grid grid-cols-3 gap-2 text-xs font-semibold">
            {(
              [
                ["system", "Ikut HP"],
                ["light", "Terang"],
                ["dark", "Gelap"],
              ] as Array<[ThemePreference, string]>
            ).map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => setTheme(val)}
                className={`rounded-xl border py-2 transition ${
                  theme === val
                    ? "border-emerald-600 bg-emerald-50 text-emerald-700 dark:border-emerald-500 dark:bg-emerald-950/60 dark:text-emerald-300"
                    : "border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <label className="flex items-center justify-between rounded-2xl bg-slate-50 px-3.5 py-2.5 text-xs dark:bg-slate-800/70">
          <span className="font-semibold text-slate-700 dark:text-slate-200">
            Mode Sensor Saldo (Rp ••••••)
          </span>
          <input
            type="checkbox"
            checked={hideAmounts}
            onChange={toggleHideAmounts}
            className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
          />
        </label>
      </section>

      {loading ? (
        <div className="rounded-3xl bg-white p-8 text-center text-xs text-slate-400 dark:bg-slate-900">
          Memuat pengaturan...
        </div>
      ) : (
        <form onSubmit={handleSave} className="space-y-5">
          {/* Core Target & Cycle */}
          <section className="space-y-4 rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              Target, Gaji & Siklus
            </h2>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Target Tabungan Nikah
              </label>
              <CurrencyInput
                value={weddingTarget}
                onChange={setWeddingTarget}
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Target Nabung per Bulan
              </label>
              <CurrencyInput
                value={monthlySavingTarget}
                onChange={setMonthlySavingTarget}
              />
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="col-span-2">
                <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Gaji Pokok
                </label>
                <CurrencyInput
                  value={defaultSalary}
                  onChange={setDefaultSalary}
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Tgl Gajian
                </label>
                <input
                  type="number"
                  min={1}
                  max={31}
                  value={paydayDay}
                  onChange={(e) => setPaydayDay(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-900 outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Mode Periode Laporan
              </label>
              <div className="mt-1.5 grid grid-cols-2 gap-2 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => setPeriodMode("payday")}
                  className={`rounded-xl border py-2.5 transition ${
                    periodMode === "payday"
                      ? "border-emerald-600 bg-emerald-50 text-emerald-700 dark:border-emerald-500 dark:bg-emerald-950/60 dark:text-emerald-300"
                      : "border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300"
                  }`}
                >
                  Siklus Gajian (Tgl {paydayDay})
                </button>
                <button
                  type="button"
                  onClick={() => setPeriodMode("calendar")}
                  className={`rounded-xl border py-2.5 transition ${
                    periodMode === "calendar"
                      ? "border-emerald-600 bg-emerald-50 text-emerald-700 dark:border-emerald-500 dark:bg-emerald-950/60 dark:text-emerald-300"
                      : "border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300"
                  }`}
                >
                  Bulan Kalender (1–31)
                </button>
              </div>
            </div>

            {/* Auto-Saving Toggle & Keywords */}
            <div className="space-y-2.5 rounded-2xl bg-slate-50 p-3.5 dark:bg-slate-800/70">
              <label className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-800 dark:text-slate-200">
                  Auto-Deteksi Setoran Tabungan Nikah
                </span>
                <input
                  type="checkbox"
                  checked={autoSavingEnabled}
                  onChange={(e) => setAutoSavingEnabled(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                />
              </label>

              {autoSavingEnabled ? (
                <div>
                  <label className="text-[11px] font-medium text-slate-600 dark:text-slate-400">
                    Kata Kunci Tujuan Transfer (pisahkan koma)
                  </label>
                  <input
                    type="text"
                    value={savingKeywords}
                    onChange={(e) => setSavingKeywords(e.target.value)}
                    placeholder="superbank, tabungan nikah, deposito"
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  />
                </div>
              ) : (
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Nonaktif: semua email keluar Mandiri masuk sebagai pengeluaran
                  sampai kamu tandai manual.
                </p>
              )}
            </div>
          </section>

          {/* Budget per Category */}
          <section className="space-y-3 rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                Pagu Budget per Kategori
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Isi 0 jika tidak ingin memasang batas pada kategori tersebut.
              </p>
            </div>

            <div className="space-y-2.5">
              {EXPENSE_CATEGORIES.map((cat) => (
                <div
                  key={cat}
                  className="grid grid-cols-5 items-center gap-2 text-xs"
                >
                  <span className="col-span-2 font-medium text-slate-700 dark:text-slate-300">
                    {cat}
                  </span>
                  <div className="col-span-3">
                    <CurrencyInput
                      value={categoryBudgets[cat] ?? 0}
                      onChange={(val) =>
                        setCategoryBudgets((prev) => ({ ...prev, [cat]: val }))
                      }
                      placeholder="Tanpa batas"
                    />
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Wedding Milestones */}
          <section className="space-y-3 rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <Sparkles className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  Pos Biaya Nikah (Milestone)
                </h2>
              </div>
              <button
                type="button"
                onClick={addMilestone}
                className="inline-flex items-center gap-1 rounded-xl bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
              >
                <Plus className="h-3.5 w-3.5" />
                Tambah Pos
              </button>
            </div>

            <div className="space-y-2.5">
              {milestones.map((m, idx) => (
                <div
                  key={m.id}
                  className="flex items-center gap-2 rounded-2xl bg-slate-50 p-2.5 dark:bg-slate-800/70"
                >
                  <input
                    type="text"
                    value={m.name}
                    onChange={(e) =>
                      setMilestones((prev) =>
                        prev.map((item, i) =>
                          i === idx ? { ...item, name: e.target.value } : item
                        )
                      )
                    }
                    className="w-1/2 rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold text-slate-900 outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  />
                  <div className="w-1/2">
                    <CurrencyInput
                      value={m.target}
                      onChange={(val) =>
                        setMilestones((prev) =>
                          prev.map((item, i) =>
                            i === idx ? { ...item, target: val } : item
                          )
                        )
                      }
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setMilestones((prev) => prev.filter((_, i) => i !== idx))
                    }
                    className="rounded-lg p-1.5 text-slate-400 hover:text-rose-600"
                    aria-label="Hapus pos"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          </section>

          <button
            type="submit"
            disabled={saving}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-600 py-3.5 text-sm font-semibold text-white shadow-sm transition active:scale-[0.99] disabled:opacity-50"
          >
            <Save className="h-4 w-4" />
            {saving ? "Menyimpan..." : "Simpan Semua Pengaturan"}
          </button>
        </form>
      )}

      {/* Learned Merchant Rules */}
      {merchantRules.length > 0 ? (
        <section className="space-y-3 rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
            Merchant yang Diingat ({merchantRules.length})
          </h2>
          <div className="space-y-2">
            {merchantRules.map((rule) => (
              <div
                key={rule.id}
                className="flex items-center justify-between rounded-2xl bg-slate-50 px-3 py-2 text-xs dark:bg-slate-800/70"
              >
                <div className="min-w-0">
                  <p className="truncate font-semibold text-slate-800 dark:text-slate-200">
                    {rule.keyword}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    → {rule.category} ({rule.type})
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleDeleteRule(rule.id)}
                  className="rounded-lg p-1.5 text-slate-400 hover:text-rose-600"
                  aria-label="Hapus aturan merchant"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      {/* Sync Trigger */}
      <section className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-start gap-3">
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
          <div className="space-y-2 text-xs text-slate-600 dark:text-slate-400">
            <p className="font-bold text-slate-900 dark:text-slate-100">
              Sinkronisasi Email Livin&apos; by Mandiri
            </p>
            <p>
              Sistem hanya membaca email dari{" "}
              <code className="rounded bg-slate-100 px-1 py-0.5 text-[11px] dark:bg-slate-800">
                noreply.livin@bankmandiri.co.id
              </code>{" "}
              secara inkremental (hanya sejak sync terakhir) agar cepat dan
              bebas data ganda.
            </p>
            <button
              type="button"
              onClick={handleSyncNow}
              disabled={syncing}
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white disabled:opacity-60 dark:bg-emerald-600"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${syncing ? "animate-spin" : ""}`}
              />
              {syncing ? "Sedang Sync..." : "Sync Email Sekarang"}
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
