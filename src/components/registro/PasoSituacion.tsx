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
  const { control } = useFormContext();
  const donde = useWatch({ control, name: "situacion.donde_esta" });
  const vivienda = useWatch({ control, name: "situacion.condicion_vivienda" });
  const conDano = vivienda && vivienda !== "sin_dano";

  return (
    <div className="space-y-5">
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
