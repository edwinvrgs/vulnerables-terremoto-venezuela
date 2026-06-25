"use client";

import { useEffect, useState } from "react";
import { useFormContext, useWatch } from "react-hook-form";
import { RadioCards, TextField, ToggleField } from "@/components/form/fields";
import { BloqueMedico } from "./BloqueMedico";
import { SEVERIDAD_LESION, SEXO } from "@/lib/constants";
import { existeCedula } from "@/lib/submit";
import { normalizeCedula } from "@/lib/schemas";

/** Soft, debounced duplicate notice (does not block submission). */
function AvisoDuplicado() {
  const { control } = useFormContext();
  const cedula = useWatch({ control, name: "victima.cedula" }) as string;
  const [dup, setDup] = useState(false);

  useEffect(() => {
    const raw = (cedula ?? "").trim();
    const valido = /^[VE]-?\d{5,9}$/i.test(raw);
    const c = valido ? normalizeCedula(raw) : raw;
    // setState happens only inside the async callback, never synchronously.
    const t = setTimeout(
      async () => setDup(valido ? await existeCedula(c) : false),
      valido ? 600 : 0,
    );
    return () => clearTimeout(t);
  }, [cedula]);

  if (!dup) return null;
  return (
    <p className="rounded-lg bg-amber-50 p-3 text-sm font-medium text-media">
      Ya existe un reporte con esta cédula. Puedes continuar; un coordinador
      revisará si se trata del mismo caso.
    </p>
  );
}

export function PasoVictima() {
  const { control } = useFormContext();
  const herido = useWatch({ control, name: "victima.esta_herido" });

  return (
    <div className="space-y-5">
      <TextField
        name="victima.cedula"
        label="Cédula de identidad"
        required
        placeholder="V12345678"
        hint="Se usa para identificar el caso y evitar duplicados."
      />
      <AvisoDuplicado />

      <div className="grid gap-5 sm:grid-cols-2">
        <TextField
          name="victima.primer_nombre"
          label="Nombre"
          required
          autoComplete="given-name"
        />
        <TextField
          name="victima.primer_apellido"
          label="Apellido"
          required
          autoComplete="family-name"
        />
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <TextField
          name="victima.telefono"
          label="Teléfono"
          type="tel"
          inputMode="tel"
          required
        />
        <TextField
          name="victima.telefono2"
          label="Otro contacto (opcional)"
          type="tel"
          inputMode="tel"
          hint="Familiar o vecino"
        />
      </div>

      <TextField
        name="victima.fecha_nacimiento"
        label="Fecha de nacimiento"
        type="date"
        required
      />

      <RadioCards
        name="victima.sexo"
        label="Sexo"
        options={SEXO}
        required
        columns={3}
      />

      <ToggleField name="victima.esta_herido" label="¿Está herido/a?" />
      {herido && (
        <div className="space-y-4 rounded-lg border border-slate-200 bg-slate-50 p-4">
          <RadioCards
            name="victima.severidad_lesion"
            label="Severidad de la lesión"
            options={SEVERIDAD_LESION}
            columns={3}
          />
          <ToggleField
            name="victima.recibio_atencion"
            label="¿Ha recibido atención médica?"
          />
        </div>
      )}

      <BloqueMedico base="victima" />
    </div>
  );
}
