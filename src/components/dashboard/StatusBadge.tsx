const COLORS: Record<string, string> = {
  pendiente: "bg-amber-50 text-amber-800 ring-amber-200",
  confirmada: "bg-emerald-50 text-emerald-800 ring-emerald-200",
  descartada: "bg-slate-100 text-slate-700 ring-slate-200",
  duplicada: "bg-violet-50 text-violet-800 ring-violet-200",
  alta: "bg-emerald-50 text-emerald-800 ring-emerald-200",
  media: "bg-amber-50 text-amber-800 ring-amber-200",
  baja: "bg-slate-100 text-slate-700 ring-slate-200",
};

export function StatusBadge({ value }: { value: string }) {
  return (
    <span className={`inline-flex rounded-full px-2 py-1 text-xs font-semibold ring-1 ${COLORS[value] ?? "bg-slate-100 text-slate-700 ring-slate-200"}`}>
      {value.replaceAll("_", " ")}
    </span>
  );
}
