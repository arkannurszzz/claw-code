import type { ReactNode } from "react";

export const inputCls =
  "w-full rounded-md border border-zinc-200 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-500 dark:border-zinc-800 dark:bg-zinc-950";

export const inputClsCompact =
  "w-full rounded-md border border-zinc-200 bg-white px-2 py-1.5 text-sm outline-none focus:border-emerald-500 dark:border-zinc-800 dark:bg-zinc-950";

export function Field({
  label,
  children,
  className = "",
}: {
  label: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <label className={`space-y-1 ${className}`}>
      <span className="block text-xs uppercase tracking-wide text-zinc-500">{label}</span>
      {children}
    </label>
  );
}
