import type { Metadata, Viewport } from "next";
import "./globals.css";
import { AppPreferencesProvider } from "@/components/AppPreferencesProvider";
import { BottomNav } from "@/components/BottomNav";
import { PinGate } from "@/components/PinGate";

export const metadata: Metadata = {
  title: "Nabung Nisha",
  description:
    "Pantau pengeluaran Livin' by Mandiri otomatis dan kawal target tabungan nikahmu dari Rp 0.",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Nabung Nisha",
  },
  icons: {
    apple: "/icons/icon-192.png",
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  viewportFit: "cover",
  themeColor: "#059669",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" suppressHydrationWarning>
      <body className="min-h-dvh bg-slate-100 font-sans text-slate-900 antialiased dark:bg-black dark:text-slate-100">
        <AppPreferencesProvider>
          <PinGate>
            <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col bg-slate-50 shadow-sm dark:bg-slate-950">
              <main className="flex-1 pb-24 pt-[env(safe-area-inset-top)]">
                {children}
              </main>
              <BottomNav />
            </div>
          </PinGate>
        </AppPreferencesProvider>
      </body>
    </html>
  );
}
