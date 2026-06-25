"use client";

import { type ReactNode } from "react";
import { useFormContext, useWatch } from "react-hook-form";
import type { RegistroForm } from "@/lib/schemas";
import { calcularEdad } from "@/lib/age";
import {
  CONDICION_VIVIENDA,
  DIAS_RESTANTES,
  DONDE_ESTA,
  NECESIDADES,
  SEVERIDAD_LESION,
  SEXO,
  labelFor,
} from "@/lib/constants";

function Bloque({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-4">
      <h3 className="mb-2 text-sm font-bold text-slate-900">{titulo}</h3>
      <dl className="divide-y divide-slate-100">{children}</dl>
    </section>
  );
}

function Linea({ k, v }: { k: string; v: ReactNode }) {
  if (v == null || v === "" || (Array.isArray(v) && v.length === 0)) return null;
  return (
    <div className="flex justify-between gap-4 py-1.5 text-sm">
      <dt className="text-slate-500">{k}</dt>
      <dd className="text-right font-medium text-slate-800">{v}</dd>
    </div>
  );
}

export function PasoResumen() {
  const { control } = useFormContext();
  const data = useWatch({ control }) as RegistroForm;
  const { reporter, victima, ubicacion, situacion, grupo } = data;
  const edad = calcularEdad(victima.fecha_nacimiento);

  const necesidades = situacion.necesidades
    .map((n) => labelFor(NECESIDADES, n))
    .join(", ");

  return (
    <div className="space-y-4">
      <p className="rounded-lg bg-brand-50 p-3 text-sm text-brand-900">
        Revisa que la información esté correcta antes de enviar.
      </p>

      {reporter.es_voluntario && (
        <Bloque titulo="Reportado por un voluntario">
          <Linea k="Nombre" v={reporter.nombre_voluntario} />
          <Linea k="Teléfono" v={reporter.telefono_voluntario} />
          <Linea k="Organización" v={reporter.org_voluntario} />
        </Bloque>
      )}

      <Bloque titulo="Víctima principal">
        <Linea
          k="Nombre"
          v={`${victima.primer_nombre} ${victima.primer_apellido}`.trim()}
        />
        <Linea k="Cédula" v={victima.cedula} />
        <Linea k="Teléfono" v={victima.telefono} />
        <Linea k="Edad" v={edad != null ? `${edad} años` : null} />
        <Linea k="Sexo" v={labelFor(SEXO, victima.sexo)} />
        <Linea
          k="Lesión"
          v={
            victima.esta_herido
              ? labelFor(SEVERIDAD_LESION, victima.severidad_lesion)
              : "No"
          }
        />
        <Linea
          k="Condición crónica"
          v={victima.tiene_condicion_cronica ? "Sí" : "No"}
        />
      </Bloque>

      <Bloque titulo="Ubicación">
        <Linea k="Estado" v={ubicacion.estado} />
        <Linea k="Municipio" v={ubicacion.municipio} />
        <Linea k="Parroquia" v={ubicacion.parroquia} />
        <Linea k="Sector" v={ubicacion.sector} />
        <Linea k="Dirección" v={ubicacion.direccion} />
        <Linea
          k="Coordenadas"
          v={
            ubicacion.lat != null && ubicacion.lng != null
              ? `${ubicacion.lat.toFixed(5)}, ${ubicacion.lng.toFixed(5)}`
              : "Sin marcar"
          }
        />
      </Bloque>

      <Bloque titulo="Situación actual">
        <Linea k="Ubicación actual" v={labelFor(DONDE_ESTA, situacion.donde_esta)} />
        <Linea k="Refugio" v={situacion.nombre_refugio} />
        <Linea
          k="Vivienda"
          v={labelFor(CONDICION_VIVIENDA, situacion.condicion_vivienda)}
        />
        <Linea
          k="Daño estimado"
          v={situacion.pct_dano != null ? `${situacion.pct_dano}%` : null}
        />
        <Linea k="Comida" v={labelFor(DIAS_RESTANTES, situacion.dias_comida)} />
        <Linea k="Agua potable" v={situacion.tiene_agua ? "Sí" : "No"} />
        <Linea k="Electricidad" v={situacion.tiene_electricidad ? "Sí" : "No"} />
        <Linea k="Ropa adecuada" v={situacion.tiene_ropa ? "Sí" : "No"} />
        <Linea k="Necesidades" v={necesidades} />
      </Bloque>

      <Bloque titulo="Grupo">
        <Linea k="Niños" v={grupo.num_ninos || null} />
        <Linea k="Adultos" v={grupo.num_adultos || null} />
        <Linea k="Ancianos" v={grupo.num_ancianos || null} />
        <Linea k="Con discapacidad" v={grupo.num_discapacidad || null} />
        <Linea
          k="Personas detalladas"
          v={grupo.personas.length || "Ninguna"}
        />
      </Bloque>
    </div>
  );
}
