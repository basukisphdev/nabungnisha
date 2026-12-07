"use client";

import { useEffect, useState } from "react";
import { Lock } from "lucide-react";

export function PinGate({ children }: { children: React.ReactNode }) {
  const [status, setStatus] = useState<"checking" | "locked" | "unlocked">(
    "checking"
  );
  const [pin, setPin] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    fetch("/api/auth")
      .then((res) => res.json())
      .then((data: { pinEnabled?: boolean; authenticated?: boolean }) => {
        if (!active) return;
        if (!data.pinEnabled || data.authenticated) {
          setStatus("unlocked");
        } else {
          setStatus("locked");
        }
      })
      .catch(() => {
        if (active) setStatus("unlocked");
      });
    return () => {
      active = false;
    };
  }, []);

  async function handleUnlock(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const res = await fetch("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pin }),
      });
      if (res.ok) {
        setStatus("unlocked");
        setPin("");
      } else {
        const data = (await res.json().catch(() => ({}))) as {
          message?: string;
        };
        setError(data.message ?? "PIN salah.");
      }
    } catch {
      setError("Gagal memeriksa PIN.");
    } finally {
      setSubmitting(false);
    }
  }

  if (status === "checking") {
    return (
      <div className="mx-auto flex min-h-dvh max-w-md items-center justify-center bg-slate-50">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-emerald-200 border-t-emerald-600" />
      </div>
    );
  }

  if (status === "locked") {
    return (
      <div className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center bg-slate-50 px-6">
        <div className="w-full rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
            <Lock className="h-6 w-6" />
          </div>
          <h1 className="text-center text-lg font-bold text-slate-900">
            Nabung Nisha
          </h1>
          <p className="mt-1 text-center text-xs text-slate-500">
            Masukkan PIN untuk membuka catatan tabungan nikahmu.
          </p>
          <form onSubmit={handleUnlock} className="mt-5 space-y-3">
            <input
              type="password"
              inputMode="numeric"
              autoFocus
              value={pin}
              onChange={(e) => setPin(e.target.value)}
              placeholder="Masukkan PIN..."
              className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-center text-lg tracking-widest outline-none focus:border-emerald-500 focus:bg-white"
            />
            {error ? (
              <p className="text-center text-xs font-medium text-rose-600">
                {error}
              </p>
            ) : null}
            <button
              type="submit"
              disabled={submitting || !pin.trim()}
              className="w-full rounded-2xl bg-emerald-600 py-3 text-sm font-semibold text-white transition active:scale-[0.99] disabled:opacity-50"
            >
              {submitting ? "Memeriksa..." : "Buka Aplikasi"}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
