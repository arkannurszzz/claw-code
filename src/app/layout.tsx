import type { Metadata } from "next";
import Link from "next/link";
import { NavTabs } from "@/components/NavTabs";
import "./globals.css";

export const metadata: Metadata = {
  title: "Cuan Toolkit",
  description:
    "Empat alat sederhana buat cari cuan: arbitrage scanner, trading bot backtester, crypto affiliate, Shopee affiliate.",
};

const themeBoot = `
(function () {
  try {
    var saved = localStorage.getItem('cuan.theme');
    var prefersLight = window.matchMedia('(prefers-color-scheme: light)').matches;
    var theme = saved === 'light' || saved === 'dark' ? saved : (prefersLight ? 'light' : 'dark');
    document.documentElement.classList.toggle('dark', theme === 'dark');
    document.documentElement.style.colorScheme = theme;
  } catch (e) {}
})();
`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeBoot }} />
      </head>
      <body className="min-h-screen bg-zinc-50 text-zinc-900 dark:bg-zinc-950 dark:text-zinc-50">
        <header className="sticky top-0 z-30 border-b border-zinc-200 bg-zinc-50/80 backdrop-blur dark:border-zinc-800 dark:bg-zinc-950/80">
          <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-3 sm:px-6 lg:flex-row lg:items-center">
            <Link href="/" className="flex items-center gap-2 font-semibold">
              <span className="grid h-7 w-7 place-items-center rounded-md bg-gradient-to-br from-emerald-500 to-cyan-500 text-white">
                Rp
              </span>
              <span>Cuan Toolkit</span>
            </Link>
            <div className="lg:ml-6">
              <NavTabs />
            </div>
          </div>
        </header>
        <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">{children}</main>
        <footer className="mx-auto max-w-7xl px-4 py-8 text-center text-xs text-zinc-500 sm:px-6">
          Bukan saran investasi. Risiko trading & affiliate ditanggung sendiri.
        </footer>
      </body>
    </html>
  );
}
