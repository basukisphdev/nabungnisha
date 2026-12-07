"use client";

interface CurrencyInputProps {
  value: number;
  onChange: (next: number) => void;
  placeholder?: string;
  className?: string;
  quickChips?: number[];
  autoFocus?: boolean;
}

function formatWithDots(val: number): string {
  if (!val || val <= 0) return "";
  return new Intl.NumberFormat("id-ID").format(Math.round(val));
}

function formatChipLabel(n: number): string {
  if (n >= 1_000_000) return `+${n / 1_000_000}jt`;
  if (n >= 1_000) return `+${n / 1_000}rb`;
  return `+${n}`;
}

export function CurrencyInput({
  value,
  onChange,
  placeholder = "0",
  className = "",
  quickChips,
  autoFocus,
}: CurrencyInputProps) {
  function handleTextChange(raw: string) {
    const digits = raw.replace(/[^0-9]/g, "");
    const parsed = digits ? Number.parseInt(digits, 10) : 0;
    onChange(Number.isFinite(parsed) ? parsed : 0);
  }

  return (
    <div className="space-y-2">
      <div className="relative">
        <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400 dark:text-slate-500">
          Rp
        </span>
        <input
          type="text"
          inputMode="numeric"
          autoFocus={autoFocus}
          value={formatWithDots(value)}
          onChange={(e) => handleTextChange(e.target.value)}
          placeholder={placeholder}
          className={`w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-3.5 text-sm font-bold text-slate-900 tabular-nums outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 ${className}`}
        />
      </div>

      {quickChips && quickChips.length > 0 ? (
        <div className="flex flex-wrap gap-1.5">
          {quickChips.map((chip) => (
            <button
              key={chip}
              type="button"
              onClick={() => onChange(Math.max(0, value) + chip)}
              className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-600 transition active:scale-95 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
            >
              {formatChipLabel(chip)}
            </button>
          ))}
          {value > 0 ? (
            <button
              type="button"
              onClick={() => onChange(0)}
              className="rounded-lg px-2 py-1 text-[11px] font-medium text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
            >
              Reset
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
