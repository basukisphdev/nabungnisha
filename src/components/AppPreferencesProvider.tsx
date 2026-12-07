"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { AlertCircle, CheckCircle2 } from "lucide-react";
import { formatRupiah, formatShortRupiah } from "@/lib/format";

export type ThemePreference = "system" | "light" | "dark";

interface ToastItem {
  id: number;
  message: string;
  tone: "success" | "error";
}

interface AppPreferencesContextValue {
  theme: ThemePreference;
  setTheme: (next: ThemePreference) => void;
  resolvedDark: boolean;
  hideAmounts: boolean;
  toggleHideAmounts: () => void;
  formatMoney: (amount: number, short?: boolean) => string;
  showToast: (message: string, tone?: "success" | "error") => void;
}

const AppPreferencesContext = createContext<AppPreferencesContextValue | null>(
  null
);

const THEME_STORAGE_KEY = "nabung_theme";
const HIDE_STORAGE_KEY = "nabung_hide_amounts";

export function AppPreferencesProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [theme, setThemeState] = useState<ThemePreference>("system");
  const [resolvedDark, setResolvedDark] = useState(false);
  const [hideAmounts, setHideAmounts] = useState(false);
  const [toast, setToast] = useState<ToastItem | null>(null);

  useEffect(() => {
    try {
      const savedTheme = localStorage.getItem(THEME_STORAGE_KEY);
      if (
        savedTheme === "system" ||
        savedTheme === "light" ||
        savedTheme === "dark"
      ) {
        setThemeState(savedTheme);
      }
      const savedHide = localStorage.getItem(HIDE_STORAGE_KEY);
      if (savedHide === "true") {
        setHideAmounts(true);
      }
    } catch {
      // Ignore storage access errors in private browsing
    }
  }, []);

  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");

    const applyTheme = () => {
      const isDark =
        theme === "dark" || (theme === "system" && media.matches);
      setResolvedDark(isDark);
      document.documentElement.classList.toggle("dark", isDark);
    };

    applyTheme();
    media.addEventListener("change", applyTheme);
    return () => media.removeEventListener("change", applyTheme);
  }, [theme]);

  const setTheme = useCallback((next: ThemePreference) => {
    setThemeState(next);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      // ignore
    }
  }, []);

  const toggleHideAmounts = useCallback(() => {
    setHideAmounts((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(HIDE_STORAGE_KEY, String(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const formatMoney = useCallback(
    (amount: number, short = false) => {
      if (hideAmounts) return "Rp ••••••";
      return short ? formatShortRupiah(amount) : formatRupiah(amount);
    },
    [hideAmounts]
  );

  const showToast = useCallback(
    (message: string, tone: "success" | "error" = "success") => {
      const id = Date.now();
      setToast({ id, message, tone });
      setTimeout(() => {
        setToast((current) => (current?.id === id ? null : current));
      }, 3800);
    },
    []
  );

  return (
    <AppPreferencesContext.Provider
      value={{
        theme,
        setTheme,
        resolvedDark,
        hideAmounts,
        toggleHideAmounts,
        formatMoney,
        showToast,
      }}
    >
      {children}

      {toast ? (
        <div className="pointer-events-none fixed bottom-20 left-1/2 z-50 w-full max-w-md -translate-x-1/2 px-4">
          <div
            className={`animate-slide-up pointer-events-auto flex items-center gap-2.5 rounded-2xl border px-4 py-3 text-xs font-semibold shadow-lg backdrop-blur-md ${
              toast.tone === "error"
                ? "border-rose-200 bg-rose-50/95 text-rose-800 dark:border-rose-800/60 dark:bg-rose-950/95 dark:text-rose-200"
                : "border-emerald-200 bg-emerald-50/95 text-emerald-900 dark:border-emerald-800/60 dark:bg-emerald-950/95 dark:text-emerald-100"
            }`}
          >
            {toast.tone === "error" ? (
              <AlertCircle className="h-4 w-4 shrink-0 text-rose-500" />
            ) : (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
            )}
            <span className="flex-1">{toast.message}</span>
          </div>
        </div>
      ) : null}
    </AppPreferencesContext.Provider>
  );
}

export function useAppPreferences(): AppPreferencesContextValue {
  const ctx = useContext(AppPreferencesContext);
  if (!ctx) {
    throw new Error(
      "useAppPreferences must be used within AppPreferencesProvider"
    );
  }
  return ctx;
}
