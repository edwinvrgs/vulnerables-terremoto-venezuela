"use client";

import { useEffect } from "react";
import { useFormContext, useWatch } from "react-hook-form";
import { SelectField, TextField } from "@/components/form/fields";
import { LocationPicker } from "./LocationPicker";
import { ESTADOS, municipiosDe } from "@/data/venezuela";

export function PasoUbicacion() {
  const { control, setValue, getValues } = useFormContext();
  const estado = useWatch({ control, name: "ubicacion.estado" }) as string;
  const municipios = estado ? municipiosDe(estado) : [];

  // When the estado changes, drop a municipio that no longer belongs to it.
  useEffect(() => {
    const m = getValues("ubicacion.municipio");
    if (m && !municipiosDe(estado).includes(m)) {
      setValue("ubicacion.municipio", "");
    }
  }, [estado, getValues, setValue]);

  return (
    <div className="space-y-5">
      <div className="rounded-xl border-2 border-amber-400 bg-amber-50 p-4">
        <p className="text-sm font-bold text-amber-800">
          Tu ubicación GPS es fundamental para recibir ayuda
        </p>
        <p className="mt-1 text-sm text-amber-700">
          Usa el botón <strong>«Usar GPS»</strong> más abajo para que los equipos de rescate
          y ayuda lleguen exactamente donde estás. Una dirección escrita puede ser imprecisa
          en zonas afectadas por el terremoto.
        </p>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <SelectField
          name="ubicacion.estado"
          label="Estado"
          options={ESTADOS}
          required
        />
        <SelectField
          name="ubicacion.municipio"
          label="Municipio"
          options={municipios}
          required
          disabled={!estado}
          placeholder={estado ? "Selecciona…" : "Elige un estado primero"}
        />
      </div>

      <TextField name="ubicacion.parroquia" label="Parroquia (opcional)" />
      <TextField
        name="ubicacion.sector"
        label="Sector / Urbanización / Barrio"
      />
      <TextField
        name="ubicacion.direccion"
        label="Dirección (opcional)"
        hint="Ayuda a los voluntarios a encontrar a la persona."
      />

      <div>
        <span className="block text-sm font-medium text-slate-800">
          Ubicación en el mapa
        </span>
        <p className="mb-2 mt-0.5 text-xs text-slate-500">
          Usa el GPS, busca por la dirección que escribiste, o toca el mapa para
          marcar el punto.
        </p>
        <LocationPicker />
      </div>
    </div>
  );
}
