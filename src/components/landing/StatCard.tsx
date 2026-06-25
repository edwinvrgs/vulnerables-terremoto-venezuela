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
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className={`text-2xl font-bold sm:text-3xl ${accent}`}>{value}</div>
      <div className="mt-1 text-xs text-slate-600 sm:text-sm">{label}</div>
    </div>
  );
}
