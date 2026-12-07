import type { PeriodMode } from "./types";

function getJakartaDateParts(date: Date = new Date()): {
  year: number;
  month: number;
  day: number;
} {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);

  const year = Number.parseInt(
    parts.find((p) => p.type === "year")?.value ?? "2026",
    10
  );
  const month = Number.parseInt(
    parts.find((p) => p.type === "month")?.value ?? "1",
    10
  );
  const day = Number.parseInt(
    parts.find((p) => p.type === "day")?.value ?? "1",
    10
  );

  return { year, month, day };
}

function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

function clampDay(year: number, month: number, day: number): number {
  return Math.min(Math.max(1, day), daysInMonth(year, month));
}

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

function formatMonthKey(year: number, month: number): string {
  const d = new Date(Date.UTC(year, month - 1, 1));
  return `${d.getUTCFullYear()}-${pad2(d.getUTCMonth() + 1)}`;
}

function shiftYearMonth(
  year: number,
  month: number,
  delta: number
): { year: number; month: number } {
  const d = new Date(Date.UTC(year, month - 1 + delta, 1));
  return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1 };
}

function formatShortDate(year: number, month: number, day: number): string {
  const d = new Date(Date.UTC(year, month - 1, day));
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  }).format(d);
}

function formatLongMonthYear(year: number, month: number): string {
  const d = new Date(Date.UTC(year, month - 1, 1));
  return new Intl.DateTimeFormat("id-ID", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(d);
}

/**
 * Returns the active YYYY-MM key in Asia/Jakarta.
 * For 'payday' mode when paydayDay > 1 and today >= paydayDay,
 * returns the next calendar month (where the current payday cycle ends).
 */
export function getActivePeriodMonthKey(
  mode: PeriodMode,
  paydayDay: number,
  now: Date = new Date()
): string {
  const { year, month, day } = getJakartaDateParts(now);
  if (mode === "payday" && paydayDay > 1 && day >= clampDay(year, month, paydayDay)) {
    const next = shiftYearMonth(year, month, 1);
    return formatMonthKey(next.year, next.month);
  }
  return formatMonthKey(year, month);
}

/**
 * Computes inclusive ISO bounds (+07:00) and human-readable label for a monthKey.
 * Example ('payday', paydayDay=25, monthKey='2026-12'):
 *   2026-11-25T00:00:00+07:00 .. 2026-12-24T23:59:59+07:00 ("25 Nov – 24 Des 2026")
 */
export function getPeriodBounds(
  monthKey: string,
  mode: PeriodMode,
  paydayDay: number
): { startIso: string; endIso: string; label: string } {
  const [yStr, mStr] = monthKey.split("-");
  const year = Number.parseInt(yStr, 10) || 2026;
  const month = Number.parseInt(mStr, 10) || 1;
  const safePayday = Math.min(31, Math.max(1, Math.round(paydayDay || 25)));

  if (mode === "calendar" || safePayday === 1) {
    const lastDay = daysInMonth(year, month);
    return {
      startIso: `${year}-${pad2(month)}-01T00:00:00+07:00`,
      endIso: `${year}-${pad2(month)}-${pad2(lastDay)}T23:59:59+07:00`,
      label: formatLongMonthYear(year, month),
    };
  }

  const prev = shiftYearMonth(year, month, -1);
  const startDay = clampDay(prev.year, prev.month, safePayday);

  // End date is 1 day before payday in the target month
  const endCandidateDay = clampDay(year, month, safePayday) - 1;
  let endYear = year;
  let endMonth = month;
  let endDay = endCandidateDay;

  if (endDay < 1) {
    endYear = prev.year;
    endMonth = prev.month;
    endDay = daysInMonth(prev.year, prev.month);
  }

  const startLabel = formatShortDate(prev.year, prev.month, startDay);
  const endLabel = formatShortDate(endYear, endMonth, endDay);

  return {
    startIso: `${prev.year}-${pad2(prev.month)}-${pad2(startDay)}T00:00:00+07:00`,
    endIso: `${endYear}-${pad2(endMonth)}-${pad2(endDay)}T23:59:59+07:00`,
    label: `${startLabel} – ${endLabel} ${endYear}`,
  };
}

/**
 * Returns remaining days (>= 1, inclusive of today) until the next payday in Asia/Jakarta.
 */
export function getDaysUntilNextPayday(
  paydayDay: number,
  now: Date = new Date()
): number {
  const { year, month, day } = getJakartaDateParts(now);
  const safePayday = Math.min(31, Math.max(1, Math.round(paydayDay || 25)));

  let targetYear = year;
  let targetMonth = month;
  let targetDay = clampDay(year, month, safePayday);

  if (day >= targetDay) {
    const next = shiftYearMonth(year, month, 1);
    targetYear = next.year;
    targetMonth = next.month;
    targetDay = clampDay(targetYear, targetMonth, safePayday);
  }

  const todayUtc = Date.UTC(year, month - 1, day);
  const nextPaydayUtc = Date.UTC(targetYear, targetMonth - 1, targetDay);
  const diffDays = Math.round((nextPaydayUtc - todayUtc) / (24 * 60 * 60 * 1000));
  return Math.max(1, diffDays);
}

export function isIsoInPeriod(
  iso: string,
  startIso: string,
  endIso: string
): boolean {
  const ts = new Date(iso).getTime();
  const startTs = new Date(startIso).getTime();
  const endTs = new Date(endIso).getTime();
  if (Number.isNaN(ts) || Number.isNaN(startTs) || Number.isNaN(endTs)) {
    return false;
  }
  return ts >= startTs && ts <= endTs;
}
