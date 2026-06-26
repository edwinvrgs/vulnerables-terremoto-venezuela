import { ReactNode } from "react";

export type StatCardType =
  | "reportes"
  | "afectadas"
  | "refugio"
  | "atrapados"
  | "medicos"
  | "calle"
  | "ninos"
  | "ancianos"
  | "discapacidad"
  | "heridos";

const ICONS: Record<StatCardType, ReactNode> = {
  reportes: (
    <svg className="h-5 w-5 text-slate-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2M9 12h6m-6 4h3" />
    </svg>
  ),
  afectadas: (
    <svg className="h-5 w-5 text-brand-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
      <path strokeLinecap="round" strokeLinejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
    </svg>
  ),
  refugio: (
    <svg className="h-5 w-5 text-lime-700" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
      <path strokeLinecap="round" strokeLinejoin="round" d="M3 11.5 12 4l9 7.5M5 10v9a1 1 0 001 1h4v-5h4v5h4a1 1 0 001-1v-9" />
    </svg>
  ),
  atrapados: (
    <svg className="h-5 w-5 text-red-700" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
      <path strokeLinecap="round" strokeLinejoin="round" d="M4 15h6v5H4zm10-3h6v8h-6zM7 4h6v7H7zm8-1 4 4m-4 0 4-4M4 10l3-3 3 3" />
    </svg>
  ),
  medicos: (
    <svg className="h-5 w-5 text-rose-700" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 21s-7-4.35-7-10a4 4 0 017-2.65A4 4 0 0119 11c0 5.65-7 10-7 10Z" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 7v4m-2-2h4" />
    </svg>
  ),
  calle: (
    <svg className="h-5 w-5 text-orange-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
    </svg>
  ),
  ninos: (
    <svg className="h-5 w-5 text-pink-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
      <path strokeLinecap="round" strokeLinejoin="round" d="M14.828 14.828a4 4 0 01-5.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  ),
  ancianos: (
    <svg className="h-5 w-5 text-violet-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 13a3 3 0 100-6 3 3 0 000 6Zm-5 8a5 5 0 0110 0M19 8h2M20 7v2" />
    </svg>
  ),
  discapacidad: (
    <svg className="h-5 w-5 text-sky-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
      <path strokeLinecap="round" strokeLinejoin="round" d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 100-6 3 3 0 000 6z" />
    </svg>
  ),
  heridos: (
    <svg className="h-5 w-5 text-red-700" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
    </svg>
  ),
};

export function StatCard({
  label,
  value,
  type = "reportes",
  accent = "text-slate-900",
}: {
  label: string;
  value: string | number;
  type?: StatCardType;
  accent?: string;
}) {
  const toneClasses: Record<StatCardType, { card: string; chip: string }> = {
    reportes: {
      card: "hover:border-slate-300",
      chip: "bg-slate-100",
    },
    afectadas: {
      card: "hover:border-brand-200",
      chip: "bg-brand-50",
    },
    refugio: {
      card: "border-lime-100 bg-gradient-to-br from-lime-50/75 via-yellow-50/75 to-white",
      chip: "bg-lime-50",
    },
    atrapados: {
      card: "border-red-100 bg-gradient-to-br from-red-50/72 via-rose-50/72 to-white",
      chip: "bg-red-50",
    },
    medicos: {
      card: "border-rose-100 bg-gradient-to-br from-rose-50/72 via-red-50/68 to-white",
      chip: "bg-rose-50",
    },
    calle: {
      card: "border-orange-100 bg-gradient-to-br from-orange-50/72 via-amber-50/72 to-white",
      chip: "bg-orange-50",
    },
    ninos: {
      card: "hover:border-pink-200",
      chip: "bg-pink-50",
    },
    ancianos: {
      card: "hover:border-violet-200",
      chip: "bg-violet-50",
    },
    discapacidad: {
      card: "hover:border-sky-200",
      chip: "bg-sky-50",
    },
    heridos: {
      card: "border-red-200 bg-gradient-to-br from-red-50/78 via-white to-white shadow-red-100/40",
      chip: "bg-red-50",
    },
  };

  const tone = toneClasses[type];

  return (
    <div
      className={`relative flex min-h-[108px] flex-col justify-between rounded-lg border bg-white p-5 shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md ${tone.card}`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold leading-snug text-slate-500 sm:text-[13px]">{label}</span>
        <div className={`rounded-lg p-1.5 ${tone.chip}`}>
          {ICONS[type]}
        </div>
      </div>
      <div className={`mt-2 text-2xl font-bold tracking-tight tabular-nums sm:text-3xl ${accent}`}>
        {value}
      </div>
    </div>
  );
}
