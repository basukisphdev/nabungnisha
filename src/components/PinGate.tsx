"use client";

import { useCallback, useEffect, useState } from "react";
import { Delete, Lock } from "lucide-react";

const NUMPAD_KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9"] as const;

export function PinGate({ children }: { children: React.ReactNode }) {
  const [status, setStatus] = useState<"checking" | "locked" | "unlocked">(
    "checking"
  );
  const [pinLength, setPinLength] = useState(6);
  const [pin, setPin] = useState("");
  const [error, setError] = useState("");
  const [shaking, setShaking] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    fetch("/api/auth", { cache: "no-store" })
      .then((res) => {
        if (!res.ok) throw new Error("Auth check failed");
        return res.json();
      })
      .then(
        (data: {
          pinEnabled?: boolean;
          authenticated?: boolean;
          pinLength?: number;
        }) => {
          if (!active) return;
          if (data.pinLength && data.pinLength > 0) {
            setPinLength(data.pinLength);
          }
          if (!data.pinEnabled || data.authenticated) {
            setStatus("unlocked");
          } else {
            setStatus("locked");
          }
        }
      )
      .catch(() => {
        if (active) {
          setStatus("locked");
          setError("Gagal memeriksa sesi. Masukkan PIN atau muat ulang.");
        }
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    function handleManualLock() {
      setPin("");
      setError("");
      setStatus("locked");
      void fetch("/api/auth", { method: "DELETE", cache: "no-store" });
    }
    window.addEventListener("nabung:lock", handleManualLock);
    return () => window.removeEventListener("nabung:lock", handleManualLock);
  }, []);

  const submitPin = useCallback(async (candidate: string) => {
    if (!candidate.trim()) return;
    setError("");
    setSubmitting(true);
    try {
      const res = await fetch("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pin: candidate }),
      });
      if (res.ok) {
        setStatus("unlocked");
        setPin("");
      } else {
        const data = (await res.json().catch(() => ({}))) as {
          message?: string;
        };
        setError(data.message ?? "PIN salah.");
        setShaking(true);
        setPin("");
        setTimeout(() => setShaking(false), 380);
      }
    } catch {
      setError("Gagal memeriksa PIN.");
      setPin("");
    } finally {
      setSubmitting(false);
    }
  }, []);

  const handleDigit = useCallback(
    (digit: string) => {
      if (submitting) return;
      setError("");
      setPin((prev) => {
        if (prev.length >= pinLength) return prev;
        const next = prev + digit;
        if (next.length === pinLength) {
          void submitPin(next);
        }
        return next;
      });
    },
    [pinLength, submitting, submitPin]
  );

  const handleBackspace = useCallback(() => {
    if (submitting) return;
    setError("");
    setPin((prev) => prev.slice(0, -1));
  }, [submitting]);

  useEffect(() => {
    if (status !== "locked") return;
    function onKeyDown(e: KeyboardEvent) {
      if (/^[0-9]$/.test(e.key)) {
        e.preventDefault();
        handleDigit(e.key);
      } else if (e.key === "Backspace") {
        e.preventDefault();
        handleBackspace();
      } else if (e.key === "Enter" && pin.length > 0) {
        e.preventDefault();
        void submitPin(pin);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [status, handleDigit, handleBackspace, pin, submitPin]);

  if (status === "checking") {
    return (
      <div className="mx-auto flex min-h-dvh max-w-md items-center justify-center bg-slate-50 dark:bg-slate-950">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-emerald-200 border-t-emerald-600 dark:border-emerald-900 dark:border-t-emerald-400" />
      </div>
    );
  }

  if (status === "locked") {
    return (
      <div className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-between bg-slate-50 px-6 py-10 dark:bg-slate-950">
        <div className="flex w-full flex-col items-center pt-6">
          <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400">
            <Lock className="h-7 w-7" />
          </div>
          <h1 className="text-xl font-extrabold text-slate-900 dark:text-slate-100">
            Nabung Nisha
          </h1>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Masukkan {pinLength} digit PIN keamananmu
          </p>

          {/* Indicator dots */}
          <div
            className={`mt-7 flex items-center gap-3.5 ${
              shaking ? "animate-shake" : ""
            }`}
          >
            {Array.from({ length: pinLength }).map((_, idx) => {
              const filled = idx < pin.length;
              return (
                <span
                  key={idx}
                  className={`h-3.5 w-3.5 rounded-full border transition-all duration-150 ${
                    filled
                      ? "scale-110 border-emerald-600 bg-emerald-600 dark:border-emerald-400 dark:bg-emerald-400"
                      : "border-slate-300 bg-transparent dark:border-slate-700"
                  }`}
                />
              );
            })}
          </div>

          <div className="mt-4 h-5 text-center">
            {error ? (
              <p className="text-xs font-semibold text-rose-600 dark:text-rose-400">
                {error}
              </p>
            ) : submitting ? (
              <p className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
                Memeriksa PIN...
              </p>
            ) : null}
          </div>
        </div>

        {/* Native iOS-style Numpad */}
        <div className="w-full max-w-[280px] pb-4">
          <div className="grid grid-cols-3 gap-4">
            {NUMPAD_KEYS.map((key) => (
              <button
                key={key}
                type="button"
                disabled={submitting}
                onClick={() => handleDigit(key)}
                className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-white text-2xl font-bold text-slate-900 shadow-xs ring-1 ring-slate-200/80 transition active:scale-90 active:bg-slate-100 disabled:opacity-50 dark:bg-slate-900 dark:text-slate-100 dark:ring-slate-800 dark:active:bg-slate-800"
              >
                {key}
              </button>
            ))}

            <div className="mx-auto h-16 w-16" />

            <button
              type="button"
              disabled={submitting}
              onClick={() => handleDigit("0")}
              className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-white text-2xl font-bold text-slate-900 shadow-xs ring-1 ring-slate-200/80 transition active:scale-90 active:bg-slate-100 disabled:opacity-50 dark:bg-slate-900 dark:text-slate-100 dark:ring-slate-800 dark:active:bg-slate-800"
            >
              0
            </button>

            <button
              type="button"
              disabled={submitting || pin.length === 0}
              onClick={handleBackspace}
              aria-label="Hapus digit"
              className="mx-auto flex h-16 w-16 items-center justify-center rounded-full text-slate-600 transition active:scale-90 active:bg-slate-200/60 disabled:opacity-30 dark:text-slate-300 dark:active:bg-slate-800"
            >
              <Delete className="h-6 w-6" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
