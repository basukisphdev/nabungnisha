"use client";

import { useState } from "react";
import { Check, Mail, Plus, Sparkles, Trash2, X } from "lucide-react";
import { CurrencyInput } from "@/components/CurrencyInput";
import { formatRupiah } from "@/lib/format";
import {
  ALL_CATEGORIES,
  type Transaction,
  type TransactionType,
} from "@/lib/types";

interface AddModalProps {
  open: boolean;
  defaultSalary: number;
  initialTab?: "manual" | "salary" | "paste";
  onClose: () => void;
  onSuccess: (message: string) => void;
}

export function AddTransactionModal({
  open,
  defaultSalary,
  initialTab = "manual",
  onClose,
  onSuccess,
}: AddModalProps) {
  const [tab, setTab] = useState<"manual" | "salary" | "paste">(initialTab);
  const [type, setType] = useState<TransactionType>("expense");
  const [amount, setAmount] = useState(0);
  const [counterparty, setCounterparty] = useState("");
  const [category, setCategory] = useState("Makan & Minum");
  const [note, setNote] = useState("");
  const [salaryAmount, setSalaryAmount] = useState(defaultSalary);
  const [salaryNote, setSalaryNote] = useState("Gaji Bulanan Bank Mandiri");
  const [emailText, setEmailText] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [previewInfo, setPreviewInfo] = useState<string>("");

  if (!open) return null;

  async function submitManual(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!amount || amount <= 0) {
      setError("Masukkan nominal yang valid.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/transactions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type,
          sub_type: "manual",
          amount,
          counterparty:
            counterparty.trim() ||
            (type === "saving"
              ? "Setoran Tabungan Nikah"
              : type === "income"
                ? "Pemasukan Tambahan"
                : "Jajan Tunai"),
          category:
            type === "saving"
              ? "Tabungan Nikah"
              : type === "income"
                ? "Gaji"
                : category,
          note,
        }),
      });
      if (!res.ok) {
        const d = (await res.json()) as { message?: string };
        throw new Error(d.message ?? "Gagal menyimpan.");
      }
      setAmount(0);
      setCounterparty("");
      setNote("");
      onSuccess("Transaksi berhasil dicatat.");
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menyimpan.");
    } finally {
      setLoading(false);
    }
  }

  async function submitSalary(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!salaryAmount || salaryAmount <= 0) {
      setError("Nominal gaji tidak valid.");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/transactions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "income",
          sub_type: "salary",
          amount: salaryAmount,
          counterparty: "Gaji Bank Mandiri",
          category: "Gaji",
          note: salaryNote,
        }),
      });
      if (!res.ok) {
        const d = (await res.json()) as { message?: string };
        throw new Error(d.message ?? "Gagal menyimpan gaji.");
      }
      onSuccess(`Gaji ${formatRupiah(salaryAmount)} berhasil dicatat!`);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menyimpan gaji.");
    } finally {
      setLoading(false);
    }
  }

  async function submitPasteEmail(save: boolean) {
    setError("");
    setPreviewInfo("");
    if (!emailText.trim()) {
      setError("Tempel teks email Livin' by Mandiri terlebih dahulu.");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/parse-preview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: emailText, save }),
      });
      const data = (await res.json()) as {
        ok: boolean;
        saved?: boolean;
        message?: string;
        parsed?: {
          counterparty: string;
          amount: number;
          fee: number;
          category: string;
          type: string;
        };
      };

      if (!data.ok) {
        setError(data.message ?? "Format email tidak dikenali atau gagal.");
        return;
      }

      if (save) {
        setEmailText("");
        onSuccess(data.message ?? "Email transaksi tersimpan.");
        onClose();
      } else if (data.parsed) {
        setPreviewInfo(
          `Terdeteksi: ${data.parsed.counterparty} · ${formatRupiah(data.parsed.amount)} (Adm ${formatRupiah(data.parsed.fee)}) → ${data.parsed.category}`
        );
      }
    } catch {
      setError("Gagal memproses teks email.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 backdrop-blur-[2px] sm:items-center">
      <div className="animate-slide-up w-full max-w-md rounded-t-3xl bg-white p-5 shadow-xl dark:border dark:border-slate-800 dark:bg-slate-900 sm:rounded-3xl">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
            Catat Transaksi
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-3 grid grid-cols-3 gap-1.5 rounded-2xl bg-slate-100 p-1 text-xs font-semibold dark:bg-slate-800">
          <button
            type="button"
            onClick={() => {
              setTab("manual");
              setError("");
            }}
            className={`rounded-xl py-2 transition ${
              tab === "manual"
                ? "bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-100"
                : "text-slate-500 dark:text-slate-400"
            }`}
          >
            Manual
          </button>
          <button
            type="button"
            onClick={() => {
              setTab("salary");
              setError("");
            }}
            className={`rounded-xl py-2 transition ${
              tab === "salary"
                ? "bg-white text-emerald-700 shadow-xs dark:bg-slate-900 dark:text-emerald-400"
                : "text-slate-500 dark:text-slate-400"
            }`}
          >
            Gajian Masuk
          </button>
          <button
            type="button"
            onClick={() => {
              setTab("paste");
              setError("");
            }}
            className={`rounded-xl py-2 transition ${
              tab === "paste"
                ? "bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-100"
                : "text-slate-500 dark:text-slate-400"
            }`}
          >
            Paste Email
          </button>
        </div>

        {tab === "manual" ? (
          <form onSubmit={submitManual} className="mt-4 space-y-3">
            <div className="grid grid-cols-3 gap-2 text-xs font-semibold">
              {(
                [
                  ["expense", "Pengeluaran"],
                  ["saving", "Tabungan Nikah"],
                  ["income", "Pemasukan"],
                ] as const
              ).map(([val, label]) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setType(val)}
                  className={`rounded-xl border py-2 transition ${
                    type === val
                      ? "border-emerald-600 bg-emerald-50 text-emerald-700 dark:border-emerald-500 dark:bg-emerald-950/60 dark:text-emerald-300"
                      : "border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {type === "saving" ? (
              <button
                type="button"
                onClick={() => {
                  setCounterparty("Bunga Tabungan Superbank");
                  setNote("Bunga / penyesuaian saldo tabungan");
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-50 px-3 py-1.5 text-[11px] font-semibold text-emerald-700 transition hover:bg-emerald-100 dark:bg-emerald-950/60 dark:text-emerald-300"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Preset: Catat Bunga Tabungan
              </button>
            ) : null}

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
                Nominal
              </label>
              <CurrencyInput
                value={amount}
                onChange={setAmount}
                placeholder="25.000"
                quickChips={
                  type === "saving"
                    ? [100_000, 500_000, 1_000_000]
                    : [20_000, 50_000, 100_000]
                }
              />
            </div>

            <div>
              <label className="text-xs font-medium text-slate-600 dark:text-slate-400">
                Nama Merchant / Tujuan
              </label>
              <input
                type="text"
                value={counterparty}
                onChange={(e) => setCounterparty(e.target.value)}
                placeholder="Contoh: Warteg Bahari / Superbank"
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>

            {type === "expense" ? (
              <div>
                <label className="text-xs font-medium text-slate-600 dark:text-slate-400">
                  Kategori
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                >
                  {ALL_CATEGORIES.filter(
                    (c) => c !== "Gaji" && c !== "Tabungan Nikah"
                  ).map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
            ) : null}

            <div>
              <label className="text-xs font-medium text-slate-600 dark:text-slate-400">
                Catatan (opsional)
              </label>
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Keterangan tambahan..."
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>

            {error ? (
              <p className="text-xs font-medium text-rose-600 dark:text-rose-400">
                {error}
              </p>
            ) : null}

            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-600 py-3 text-sm font-semibold text-white transition active:scale-[0.99] disabled:opacity-50"
            >
              <Plus className="h-4 w-4" />
              {loading ? "Menyimpan..." : "Simpan Transaksi"}
            </button>
          </form>
        ) : null}

        {tab === "salary" ? (
          <form onSubmit={submitSalary} className="mt-4 space-y-3">
            <div className="rounded-2xl bg-emerald-50 p-3 text-xs text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200">
              Catat gaji masuk ke Bank Mandiri dalam 1 klik. Kamu bisa sesuaikan
              nominalnya jika bulan ini ada lembur atau bonus.
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
                Nominal Gaji Masuk
              </label>
              <CurrencyInput
                value={salaryAmount}
                onChange={setSalaryAmount}
                quickChips={[100_000, 500_000, 1_000_000]}
              />
            </div>

            <div>
              <label className="text-xs font-medium text-slate-600 dark:text-slate-400">
                Keterangan
              </label>
              <input
                type="text"
                value={salaryNote}
                onChange={(e) => setSalaryNote(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>

            {error ? (
              <p className="text-xs font-medium text-rose-600 dark:text-rose-400">
                {error}
              </p>
            ) : null}

            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-600 py-3 text-sm font-semibold text-white transition active:scale-[0.99] disabled:opacity-50"
            >
              <Check className="h-4 w-4" />
              {loading ? "Menyimpan..." : "Catat Gajian Sekarang"}
            </button>
          </form>
        ) : null}

        {tab === "paste" ? (
          <div className="mt-4 space-y-3">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Copy-paste teks email notifikasi dari{" "}
              <span className="font-semibold text-slate-700 dark:text-slate-200">
                Livin&apos; by Mandiri
              </span>{" "}
              untuk langsung dites atau disimpan tanpa tunggu jadwal cron.
            </p>
            <textarea
              rows={6}
              value={emailText}
              onChange={(e) => setEmailText(e.target.value)}
              placeholder="Tempel isi email transaksi Bank Mandiri di sini..."
              className="w-full rounded-2xl border border-slate-200 bg-white p-3 text-xs text-slate-900 outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />

            {previewInfo ? (
              <div className="rounded-xl bg-emerald-50 p-3 text-xs font-medium text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200">
                {previewInfo}
              </div>
            ) : null}

            {error ? (
              <p className="text-xs font-medium text-rose-600 dark:text-rose-400">
                {error}
              </p>
            ) : null}

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={loading}
                onClick={() => submitPasteEmail(false)}
                className="rounded-2xl border border-slate-200 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                Tes Baca Dulu
              </button>
              <button
                type="button"
                disabled={loading}
                onClick={() => submitPasteEmail(true)}
                className="flex items-center justify-center gap-1.5 rounded-2xl bg-emerald-600 py-2.5 text-xs font-semibold text-white disabled:opacity-50"
              >
                <Mail className="h-3.5 w-3.5" />
                Baca & Simpan
              </button>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}

interface EditModalProps {
  tx: Transaction | null;
  onClose: () => void;
  onUpdated: (message: string) => void;
}

export function EditTransactionModal({
  tx,
  onClose,
  onUpdated,
}: EditModalProps) {
  const [type, setType] = useState<TransactionType>(tx?.type ?? "expense");
  const [category, setCategory] = useState(tx?.category ?? "Lainnya");
  const [note, setNote] = useState(tx?.note ?? "");
  const [rememberRule, setRememberRule] = useState(true);
  const [loading, setLoading] = useState(false);

  if (!tx) return null;

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!tx) return;
    setLoading(true);
    try {
      const nextCategory =
        type === "saving"
          ? "Tabungan Nikah"
          : type === "income"
            ? "Gaji"
            : category;
      const res = await fetch(`/api/transactions/${tx.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type,
          category: nextCategory,
          note,
          rememberRule,
        }),
      });
      if (res.ok) {
        onUpdated("Kategori transaksi diperbarui.");
        onClose();
      }
    } finally {
      setLoading(false);
    }
  }

  async function handleDelete() {
    if (!tx) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/transactions/${tx.id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        onUpdated("Transaksi dihapus.");
        onClose();
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 backdrop-blur-[2px] sm:items-center">
      <div className="animate-slide-up w-full max-w-md rounded-t-3xl bg-white p-5 shadow-xl dark:border dark:border-slate-800 dark:bg-slate-900 sm:rounded-3xl">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
              {tx.counterparty}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {tx.bank_info || tx.sub_type.toUpperCase()} ·{" "}
              {formatRupiah(tx.total_amount)}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSave} className="mt-4 space-y-3">
          <div>
            <label className="text-xs font-medium text-slate-600 dark:text-slate-400">
              Jenis Transaksi
            </label>
            <div className="mt-1 grid grid-cols-3 gap-2 text-xs font-semibold">
              {(
                [
                  ["expense", "Pengeluaran"],
                  ["saving", "Tabungan Nikah"],
                  ["income", "Pemasukan"],
                ] as const
              ).map(([val, label]) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setType(val)}
                  className={`rounded-xl border py-2 transition ${
                    type === val
                      ? "border-emerald-600 bg-emerald-50 text-emerald-700 dark:border-emerald-500 dark:bg-emerald-950/60 dark:text-emerald-300"
                      : "border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {type === "expense" ? (
            <div>
              <label className="text-xs font-medium text-slate-600 dark:text-slate-400">
                Kategori
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                {ALL_CATEGORIES.filter(
                  (c) => c !== "Gaji" && c !== "Tabungan Nikah"
                ).map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          ) : null}

          <div>
            <label className="text-xs font-medium text-slate-600 dark:text-slate-400">
              Catatan
            </label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Catatan tambahan..."
              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>

          {type !== "income" ? (
            <label className="flex items-center gap-2 rounded-xl bg-slate-50 px-3 py-2.5 text-xs text-slate-600 dark:bg-slate-800/80 dark:text-slate-300">
              <input
                type="checkbox"
                checked={rememberRule}
                onChange={(e) => setRememberRule(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
              />
              <span>
                Ingat merchant <strong>{tx.counterparty}</strong> untuk email
                berikutnya
              </span>
            </label>
          ) : null}

          <div className="flex gap-2 pt-1">
            <button
              type="button"
              disabled={loading}
              onClick={handleDelete}
              className="flex items-center justify-center gap-1.5 rounded-2xl border border-rose-200 px-4 py-3 text-xs font-semibold text-rose-600 hover:bg-rose-50 disabled:opacity-50 dark:border-rose-900/70 dark:text-rose-400 dark:hover:bg-rose-950/50"
            >
              <Trash2 className="h-4 w-4" />
              Hapus
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 rounded-2xl bg-emerald-600 py-3 text-sm font-semibold text-white transition active:scale-[0.99] disabled:opacity-50"
            >
              {loading ? "Menyimpan..." : "Simpan Perubahan"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
