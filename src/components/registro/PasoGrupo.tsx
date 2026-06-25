"use client";

import { useMemo } from "react";
import { useFieldArray, useFormContext, useWatch } from "react-hook-form";
import {
  RadioCards,
  TextField,
  ToggleField,
} from "@/components/form/fields";
import { BloqueMedico } from "./BloqueMedico";
import { RELACION, SEVERIDAD_LESION } from "@/lib/constants";
import { emptyPersona, type RegistroForm } from "@/lib/schemas";
import { calcularEdad, grupoEtario } from "@/lib/age";

function PersonaCard({
  index,
  onRemove,
}: {
  index: number;
  onRemove: () => void;
}) {
  const { control } = useFormContext();
  const base = `grupo.personas.${index}`;
  const herido = useWatch({ control, name: `${base}.esta_herido` });
  const fnac = useWatch({ control, name: `${base}.fecha_nacimiento` }) as string;
  const edad = calcularEdad(fnac);

  return (
    <div className="space-y-4 rounded-xl border border-slate-300 bg-white p-4">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold text-slate-800">Persona {index + 1}</h3>
        <button
          type="button"
          onClick={onRemove}
          className="text-sm font-medium text-critica hover:underline"
        >
          Eliminar
        </button>
      </div>

      <TextField name={`${base}.nombre`} label="Nombre" required />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField
          name={`${base}.cedula`}
          label="Cédula (opcional)"
          placeholder="V-12345678"
        />
        <TextField
          name={`${base}.fecha_nacimiento`}
          label="Fecha de nacimiento"
          type="date"
          hint={edad != null ? `Edad: ${edad} años` : undefined}
        />
      </div>

      <RadioCards
        name={`${base}.relacion`}
        label="Relación con la víctima principal"
        options={RELACION}
        required
        columns={3}
      />

      <div className="grid gap-4 sm:grid-cols-2">
        <ToggleField
          name={`${base}.tiene_discapacidad`}
          label="¿Tiene discapacidad?"
        />
        <ToggleField name={`${base}.esta_herido`} label="¿Está herido/a?" />
      </div>

      {herido && (
        <div className="space-y-4 rounded-lg border border-slate-200 bg-slate-50 p-4">
          <RadioCards
            name={`${base}.severidad_lesion`}
            label="Severidad de la lesión"
            options={SEVERIDAD_LESION}
            columns={3}
          />
          <ToggleField
            name={`${base}.recibio_atencion`}
            label="¿Ha recibido atención médica?"
          />
        </div>
      )}

      <BloqueMedico base={base} />
    </div>
  );
}

export function PasoGrupo() {
  const { control } = useFormContext<RegistroForm>();
  const { fields, append, remove } = useFieldArray({
    control,
    name: "grupo.personas",
  });
  const personas = useWatch({ control, name: "grupo.personas" });

  const cuentas = useMemo(() => {
    let ninos = 0, adultos = 0, ancianos = 0, discapacidad = 0;
    for (const p of personas ?? []) {
      const e = grupoEtario(p.fecha_nacimiento);
      if (e === "nino") ninos++;
      else if (e === "anciano") ancianos++;
      else adultos++;
      if (p.tiene_discapacidad) discapacidad++;
    }
    return { ninos, adultos, ancianos, discapacidad };
  }, [personas]);

  return (
    <div className="space-y-6">
      <div className="space-y-4">
        <h3 className="text-sm font-semibold text-slate-800">
          Personas del grupo
        </h3>
        {fields.length === 0 && (
          <p className="rounded-lg border border-dashed border-slate-300 p-4 text-sm text-slate-500">
            No has agregado personas. Si hay más afectados en el grupo,
            agrégalos aquí para que reciban ayuda.
          </p>
        )}
        {fields.map((f, i) => (
          <PersonaCard key={f.id} index={i} onRemove={() => remove(i)} />
        ))}
        <button
          type="button"
          onClick={() => append(structuredClone(emptyPersona))}
          className="min-h-11 w-full rounded-lg border border-brand-300 px-4 py-2 text-sm font-semibold text-brand-700 hover:bg-brand-50"
        >
          + Agregar persona
        </button>

        {fields.length > 0 && (
          <div className="rounded-lg bg-slate-50 p-3 text-xs text-slate-600">
            <span className="font-semibold">Composición del grupo: </span>
            {[
              cuentas.ninos > 0 && `${cuentas.ninos} niño${cuentas.ninos > 1 ? "s" : ""}`,
              cuentas.adultos > 0 && `${cuentas.adultos} adulto${cuentas.adultos > 1 ? "s" : ""}`,
              cuentas.ancianos > 0 && `${cuentas.ancianos} anciano${cuentas.ancianos > 1 ? "s" : ""}`,
              cuentas.discapacidad > 0 && `${cuentas.discapacidad} con discapacidad`,
            ]
              .filter(Boolean)
              .join(" · ") || "—"}
            <span className="ml-1 text-slate-400">(calculado por fecha de nacimiento)</span>
          </div>
        )}
      </div>
    </div>
  );
}
