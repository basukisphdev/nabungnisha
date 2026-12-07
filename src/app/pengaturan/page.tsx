"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Database, Mail, RefreshCw, Save } from "lucide-react";
import { formatJakartaDate, formatJakartaTime } from "@/lib/format";
import type { Settings, StorageMode, SyncResult } from "@/lib/types";

export default function PengaturanPage() {
  const [weddingTarget, setWeddingTarget] = useState("50000000");
  const [monthlySavingTarget, setMonthlySavingTarget] = useState("2000000");
  const [defaultSalary, setDefaultSalary] = useState("5000000");
  const [paydayDay, setPaydayDay] = useState("25");
  const [savingKeywords, setSavingKeywords] = useState(
    "superbank, tabungan nikah, deposito"
  );
  const [storageMode, setStorageMode] = useState<StorageMode>("local");
  const [imapConfigured, setImapConfigured] = useState(false);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [toast, setToast] = useState("");

  useEffect(() => {
    fetch("/api/settings", { cache: "no-store" })
      .then((res) => res.json())
      .then(
        (data: {
          settings: Settings;
          storageMode: StorageMode;
          imapConfigured: boolean;
        }) => {
          if (data.settings) {
            setWeddingTarget(String(data.settings.wedding_target));
            setMonthlySavingTarget(String(data.settings.monthly_saving_target));
            setDefaultSalary(String(data.settings.default_salary));
            setPaydayDay(String(data.settings.payday_day));
            setSavingKeywords(data.settings.saving_keywords.join(", "));
            setLastSyncedAt(data.settings.last_synced_at);
          }
          setStorageMode(data.storageMode);
          setImapConfigured(data.imapConfigured);
        }
      )
      .finally(() => setLoading(false));
  }, []);

  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(""), 4000);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          wedding_target: Number(weddingTarget),
          monthly_saving_target: Number(monthlySavingTarget),
          default_salary: Number(defaultSalary),
          payday_day: Number(paydayDay),
          saving_keywords: savingKeywords,
        }),
      });
      if (res.ok) {
        showToast("Pengaturan berhasil disimpan!");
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
      showToast(data.message);
    } finally {
      setSyncing(false);
    }
  }

  return (
    <div className="space-y-5 px-4 pt-5">
      <header>
        <h1 className="text-xl font-extrabold text-slate-900">Pengaturan</h1>
        <p className="text-xs text-slate-500">
          Target tabungan nikah & aturan otomatisasi email Mandiri
        </p>
      </header>

      {toast ? (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-800">
          {toast}
        </div>
      ) : null}

      {/* Connection Status Cards */}
      <section className="grid grid-cols-2 gap-2.5">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-3.5">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-700">
            <Database className="h-4 w-4 text-emerald-600" />
            Database
          </div>
          <p className="mt-1.5 text-xs font-bold text-slate-900">
            {storageMode === "supabase" ? "Supabase Cloud" : "JSON Lokal"}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500">
            {storageMode === "supabase"
              ? "Tersambung ke PostgreSQL"
              : "Siap pakai di laptop"}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-3.5">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-700">
            <Mail className="h-4 w-4 text-sky-600" />
            Gmail IMAP
          </div>
          <p className="mt-1.5 text-xs font-bold text-slate-900">
            {imapConfigured ? "Aktif" : "Belum Diatur"}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500">
            {lastSyncedAt
              ? `${formatJakartaDate(lastSyncedAt)} ${formatJakartaTime(lastSyncedAt)}`
              : "Atur di .env / Vercel"}
          </p>
        </div>
      </section>

      {loading ? (
        <div className="rounded-3xl bg-white p-8 text-center text-xs text-slate-400">
          Memuat pengaturan...
        </div>
      ) : (
        <form
          onSubmit={handleSave}
          className="space-y-4 rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xs"
        >
          <div>
            <label className="text-xs font-semibold text-slate-700">
              Target Tabungan Nikah (Rp)
            </label>
            <input
              type="number"
              inputMode="numeric"
              value={weddingTarget}
              onChange={(e) => setWeddingTarget(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-bold outline-none focus:border-emerald-500"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-700">
              Target Nabung per Bulan (Rp)
            </label>
            <input
              type="number"
              inputMode="numeric"
              value={monthlySavingTarget}
              onChange={(e) => setMonthlySavingTarget(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-bold outline-none focus:border-emerald-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-700">
                Gaji Pokok (Rp)
              </label>
              <input
                type="number"
                inputMode="numeric"
                value={defaultSalary}
                onChange={(e) => setDefaultSalary(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-semibold outline-none focus:border-emerald-500"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-700">
                Tanggal Gajian
              </label>
              <input
                type="number"
                min={1}
                max={31}
                value={paydayDay}
                onChange={(e) => setPaydayDay(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-semibold outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-700">
              Kata Kunci Auto-Tabungan Nikah
            </label>
            <input
              type="text"
              value={savingKeywords}
              onChange={(e) => setSavingKeywords(e.target.value)}
              placeholder="superbank, tabungan nikah, deposito"
              className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-500"
            />
            <p className="mt-1 text-[11px] text-slate-500">
              Pisahkan dengan koma. Jika email transfer Mandiri mengandung kata
              kunci ini (misal <strong>superbank</strong>), otomatis dicatat
              sebagai <strong>Setoran Tabungan Nikah</strong>.
            </p>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-600 py-3 text-sm font-semibold text-white transition active:scale-[0.99] disabled:opacity-50"
          >
            <Save className="h-4 w-4" />
            {saving ? "Menyimpan..." : "Simpan Pengaturan"}
          </button>
        </form>
      )}

      {/* Sync Trigger */}
      <section className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xs">
        <div className="flex items-start gap-3">
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
          <div className="space-y-2 text-xs text-slate-600">
            <p className="font-bold text-slate-900">
              Sinkronisasi Email Livin&apos; by Mandiri
            </p>
            <p>
              Sistem hanya membaca email dari{" "}
              <code className="rounded bg-slate-100 px-1 py-0.5 text-[11px]">
                noreply.livin@bankmandiri.co.id
              </code>{" "}
              dan otomatis melewati transaksi gagal serta mencegah data ganda
              berdasarkan No. Referensi.
            </p>
            <button
              type="button"
              onClick={handleSyncNow}
              disabled={syncing}
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white disabled:opacity-60"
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
