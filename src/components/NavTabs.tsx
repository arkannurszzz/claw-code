"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/", label: "Dashboard" },
  { href: "/arbitrage", label: "Arbitrage" },
  { href: "/bot", label: "Trading Bot" },
  { href: "/affiliate", label: "Crypto Affiliate" },
  { href: "/shopee", label: "Shopee Affiliate" },
  { href: "/admin", label: "Admin" },
];

export function NavTabs() {
  const pathname = usePathname();
  return (
    <nav className="flex gap-1 overflow-x-auto">
      {TABS.map((t) => {
        const active = t.href === "/" ? pathname === "/" : pathname.startsWith(t.href);
        return (
          <Link
            key={t.href}
            href={t.href}
            className={`whitespace-nowrap rounded-md px-3 py-1.5 text-sm font-medium transition ${
              active
                ? "bg-emerald-500/15 text-emerald-500"
                : "text-zinc-600 hover:bg-zinc-200/60 dark:text-zinc-400 dark:hover:bg-zinc-800/60"
            }`}
          >
            {t.label}
          </Link>
        );
      })}
    </nav>
  );
}
