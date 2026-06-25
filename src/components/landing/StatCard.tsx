export function StatCard({
  label,
  value,
  accent = "text-brand-700",
}: {
  label: string;
  value: string | number;
  accent?: string;
}) {
  return (
    <div className="flex min-h-[96px] flex-col justify-center rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className={`text-2xl font-bold tabular-nums sm:text-3xl ${accent}`}>{value}</div>
      <div className="mt-1 text-xs leading-snug text-slate-600 sm:text-sm">{label}</div>
    </div>
  );
}
