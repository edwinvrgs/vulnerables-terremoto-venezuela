"use client";

import { useFormContext, useWatch } from "react-hook-form";
import {
  CheckboxGroupField,
  RadioCards,
  SelectField,
  TextField,
  ToggleField,
} from "@/components/form/fields";
import {
  CONDICIONES_MEDICAS,
  DIAS_RESTANTES,
  ESTADO_EQUIPO,
  TIPO_EQUIPO,
} from "@/lib/constants";

/**
 * Chronic-condition sub-form. `base` is the path to the person object, e.g.
 * "victima" or "grupo.personas.0". Shown only when that person's
 * `tiene_condicion_cronica` toggle is on.
 */
export function BloqueMedico({ base }: { base: string }) {
  const { control } = useFormContext();
  const tiene = useWatch({ control, name: `${base}.tiene_condicion_cronica` });
  const reqMed = useWatch({ control, name: `${base}.medica.requiere_medicacion` });
  const reqEq = useWatch({ control, name: `${base}.medica.requiere_equipo` });
  const reqTrat = useWatch({ control, name: `${base}.medica.recibe_tratamiento` });

  return (
    <div className="space-y-4">
      <ToggleField
        name={`${base}.tiene_condicion_cronica`}
        label="¿Tiene alguna condición crónica de salud?"
      />

      {tiene && (
        <div className="space-y-4 rounded-lg border border-slate-200 bg-slate-50 p-4">
          <CheckboxGroupField
            name={`${base}.medica.condiciones`}
            label="Condición(es)"
            options={CONDICIONES_MEDICAS}
          />

          <ToggleField
            name={`${base}.medica.requiere_medicacion`}
            label="¿Requiere medicación diaria?"
          />
          {reqMed && (
            <>
              <TextField
                name={`${base}.medica.medicamentos`}
                label="Medicamento(s)"
                placeholder="Nombre(s), si los conoce"
              />
              <RadioCards
                name={`${base}.medica.dias_medicacion`}
                label="Días de medicación que le quedan"
                options={DIAS_RESTANTES}
                columns={3}
              />
            </>
          )}

          <ToggleField
            name={`${base}.medica.requiere_equipo`}
            label="¿Requiere equipo médico?"
          />
          {reqEq && (
            <>
              <CheckboxGroupField
                name={`${base}.medica.tipo_equipo`}
                label="Tipo de equipo"
                options={TIPO_EQUIPO}
              />
              <SelectField
                name={`${base}.medica.estado_equipo`}
                label="Estado del equipo"
                options={ESTADO_EQUIPO}
              />
            </>
          )}

          <ToggleField
            name={`${base}.medica.recibe_tratamiento`}
            label="¿Está recibiendo tratamiento actualmente?"
            hint="Diálisis, quimioterapia, etc."
          />
          {reqTrat && (
            <TextField
              name={`${base}.medica.lugar_tratamiento`}
              label="Lugar de tratamiento (antes del terremoto)"
              placeholder="Hospital o clínica"
            />
          )}
        </div>
      )}
    </div>
  );
}
