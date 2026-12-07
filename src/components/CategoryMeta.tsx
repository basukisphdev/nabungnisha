import {
  ArrowDownLeft,
  ArrowLeftRight,
  Car,
  Gem,
  MoreHorizontal,
  ShoppingBag,
  Smartphone,
  Utensils,
  Zap,
  type LucideIcon,
} from "lucide-react";

export interface CategoryStyle {
  icon: LucideIcon;
  badgeClass: string;
  barColor: string;
}

const CATEGORY_MAP: Record<string, CategoryStyle> = {
  "Makan & Minum": {
    icon: Utensils,
    badgeClass:
      "bg-orange-50 text-orange-600 dark:bg-orange-950/60 dark:text-orange-400",
    barColor: "#f97316",
  },
  "Belanja Harian": {
    icon: ShoppingBag,
    badgeClass:
      "bg-purple-50 text-purple-600 dark:bg-purple-950/60 dark:text-purple-400",
    barColor: "#9333ea",
  },
  Transport: {
    icon: Car,
    badgeClass:
      "bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400",
    barColor: "#2563eb",
  },
  "Top-up E-Wallet": {
    icon: Smartphone,
    badgeClass:
      "bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400",
    barColor: "#4f46e5",
  },
  "Tagihan & Pulsa": {
    icon: Zap,
    badgeClass:
      "bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400",
    barColor: "#d97706",
  },
  Transfer: {
    icon: ArrowLeftRight,
    badgeClass:
      "bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400",
    barColor: "#e11d48",
  },
  "Tabungan Nikah": {
    icon: Gem,
    badgeClass:
      "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400",
    barColor: "#059669",
  },
  Gaji: {
    icon: ArrowDownLeft,
    badgeClass:
      "bg-sky-50 text-sky-600 dark:bg-sky-950/60 dark:text-sky-400",
    barColor: "#0284c7",
  },
  Lainnya: {
    icon: MoreHorizontal,
    badgeClass:
      "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300",
    barColor: "#64748b",
  },
};

export function getCategoryStyle(
  category: string,
  type?: "income" | "expense" | "saving"
): CategoryStyle {
  if (type === "saving") return CATEGORY_MAP["Tabungan Nikah"];
  if (type === "income") return CATEGORY_MAP.Gaji;
  return CATEGORY_MAP[category] ?? CATEGORY_MAP.Lainnya;
}
