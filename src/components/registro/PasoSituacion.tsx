"use client";

import { useFormContext, useWatch } from "react-hook-form";
import {
  CheckboxGroupField,
  RadioCards,
  SliderField,
  TextField,
  TextareaField,
  ToggleField,
} from "@/components/form/fields";
import {
  CONDICION_VIVIENDA,
  DIAS_RESTANTES,
  DONDE_ESTA,
  NECESIDADES,
} from "@/lib/constants";

export function PasoSituacion() {
  const { control, setValue } = useFormContext();
  const donde = useWatch({ control, name: "situacion.donde_esta" });
  const vivienda = useWatch({ control, name: "situacion.condicion_vivienda" });
  const atrapado = useWatch({ control, name: "situacion.atrapado_escombros" }) as boolean;
  const lat = useWatch({ control, name: "ubicacion.lat" });
  const conDano = vivienda && vivienda !== "sin_dano";

  return (
    <div className="space-y-5">
      {/* Atrapado toggle — alta visibilidad */}
      <div className="rounded-xl border-2 border-red-400 bg-red-50 p-4">
        <p className="text-sm font-bold text-red-800">
          ¿Hay personas atrapadas bajo los escombros en este lugar?
        </p>
        <div className="mt-3 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => setValue("situacion.atrapado_escombros", true, { shouldDirty: true })}
            className={`min-h-11 rounded-lg border-2 px-4 py-2 text-sm font-semibold transition-colors ${
              atrapado
                ? "border-red-600 bg-red-600 text-white"
                : "border-red-400 bg-white text-red-700 hover:bg-red-50"
            }`}
          >
            Sí, hay personas atrapadas
          </button>
          <button
            type="button"
            onClick={() => setValue("situacion.atrapado_escombros", false, { shouldDirty: true })}
            className={`min-h-11 rounded-lg border-2 px-4 py-2 text-sm font-semibold transition-colors ${
              !atrapado
                ? "border-slate-700 bg-slate-700 text-white"
                : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
            }`}
          >
            No
          </button>
        </div>
        {atrapado && !lat && (
          <p className="mt-3 rounded-lg bg-red-100 px-3 py-2 text-sm font-medium text-red-800">
            Marcaste que hay personas atrapadas. Regresa al paso{" "}
            <strong>Ubicación</strong> y activa el GPS para que los rescatistas
            lleguen exactamente donde están.
          </p>
        )}
      </div>

      <RadioCards
        name="situacion.donde_esta"
        label="¿Dónde te encuentras ahora?"
        options={DONDE_ESTA}
        required
        columns={2}
      />
      {donde === "refugio" && (
        <TextField
          name="situacion.nombre_refugio"
          label="Nombre o dirección del refugio"
          required
        />
      )}

      <RadioCards
        name="situacion.condicion_vivienda"
        label="Condición de la vivienda"
        options={CONDICION_VIVIENDA}
        required
        columns={2}
      />
      {conDano && (
        <SliderField
          name="situacion.pct_dano"
          label="Daño estimado"
          hint="Ayuda a priorizar la reconstrucción."
        />
      )}

      <RadioCards
        name="situacion.dias_comida"
        label="Días de comida disponibles"
        options={DIAS_RESTANTES}
        required
        columns={3}
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <ToggleField name="situacion.tiene_ropa" label="¿Tiene ropa adecuada?" />
        <ToggleField
          name="situacion.tiene_agua"
          label="¿Acceso a agua potable?"
        />
        <ToggleField
          name="situacion.tiene_electricidad"
          label="¿Tiene electricidad?"
        />
      </div>

      <CheckboxGroupField
        name="situacion.necesidades"
        label="Necesidades adicionales"
        options={NECESIDADES}
      />

      <TextareaField
        name="situacion.notas"
        label="Notas adicionales (opcional)"
        placeholder="Cualquier situación que no se haya capturado arriba."
      />
    </div>
  );
}
