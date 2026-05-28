import { AdminStats } from "@/components/AdminStats";

export const metadata = { title: "Admin — Cuan Toolkit" };

export default function AdminPage() {
  return (
    <div className="space-y-4">
      <header>
        <h1 className="text-2xl font-bold tracking-tight">Admin · Click Stats</h1>
        <p className="mt-1 max-w-3xl text-sm text-zinc-500">
          Statistik klik partner affiliate. Disimpan di <code className="font-mono">data/clicks.json</code>{" "}
          (file lokal, bukan database) — buat development. Kalau dideploy ke prod, ganti backing
          store ke Postgres / Supabase di <code className="font-mono">src/lib/click-store.ts</code>.
        </p>
      </header>
      <AdminStats />
    </div>
  );
}
