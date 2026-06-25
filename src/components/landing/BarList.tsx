export type BarItem = { label: string; value: number };

export function BarList({
  title,
  items,
  color = "bg-brand-500",
  emptyText = "Sin datos aún",
}: {
  title: string;
  items: BarItem[];
  color?: string;
  emptyText?: string;
}) {
  const max = Math.max(1, ...items.map((i) => i.value));
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-4">
      <h3 className="text-sm font-semibold text-slate-800">{title}</h3>
      {items.length === 0 ? (
        <p className="mt-3 text-sm text-slate-400">{emptyText}</p>
      ) : (
        <ul className="mt-3 space-y-2">
          {items.map((i) => (
            <li key={i.label}>
              <div className="flex items-center justify-between text-sm">
                <span className="text-slate-700">{i.label}</span>
                <span className="font-medium text-slate-900">
                  {i.value.toLocaleString("es-VE")}
                </span>
              </div>
              <div
                className="mt-1 h-2 w-full overflow-hidden rounded-full bg-slate-100"
                aria-hidden="true"
              >
                <div
                  className={`h-full rounded-full ${color}`}
                  style={{ width: `${(i.value / max) * 100}%` }}
                />
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
