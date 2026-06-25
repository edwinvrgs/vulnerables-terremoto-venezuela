"use client";

import { Controller, useFormContext, useWatch } from "react-hook-form";
import { TextField } from "@/components/form/fields";

export function PasoReportero() {
  const { control } = useFormContext();
  const esVol = useWatch({ control, name: "reporter.es_voluntario" });

  return (
    <div className="space-y-5">
      <Controller
        name="reporter.es_voluntario"
        control={control}
        render={({ field }) => (
          <div className="space-y-1.5">
            <span className="block text-sm font-medium text-slate-800">
              ¿Quién está llenando este formulario?
            </span>
            <div role="radiogroup" className="grid gap-2 sm:grid-cols-2">
              {[
                { v: false, t: "Soy la víctima" },
                { v: true, t: "Soy un voluntario" },
              ].map(({ v, t }) => {
                const selected = field.value === v;
                return (
                  <button
                    key={t}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => field.onChange(v)}
                    className={`min-h-12 rounded-lg border px-4 py-3 text-sm font-medium ${
                      selected
                        ? "border-brand-600 bg-brand-50 text-brand-900 ring-1 ring-brand-600"
                        : "border-slate-300 text-slate-700 hover:border-slate-400"
                    }`}
                  >
                    {t}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      />

      {esVol && (
        <div className="space-y-4 rounded-lg border border-slate-200 bg-slate-50 p-4">
          <TextField name="reporter.nombre_voluntario" label="Tu nombre" required />
          <TextField
            name="reporter.telefono_voluntario"
            label="Tu teléfono"
            type="tel"
            inputMode="tel"
            required
          />
          <TextField
            name="reporter.org_voluntario"
            label="Organización (opcional)"
            placeholder="ONG, grupo comunitario, etc."
          />
        </div>
      )}
    </div>
  );
}
