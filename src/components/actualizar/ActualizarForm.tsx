"use client";

import { useState, type FormEvent } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import {
  actualizarSchema,
  defaultActualizar,
  type ActualizarData,
  type Persona,
} from "@/lib/schemas";
import { TextField } from "@/components/form/fields";
import { PasoSituacion } from "@/components/registro/PasoSituacion";
import { PasoGrupo } from "@/components/registro/PasoGrupo";

type Fase = "buscar" | "editar" | "confirmado";

const ESTADO_LABELS: Record<string, string> = {
  pendiente: "Pendiente de revisión",
  asignado: "Asignado a coordinador",
  en_camino: "Ayuda en camino",
  atendido: "Atendido",
  cerrado: "Cerrado",
  duplicado: "Duplicado",
};

function mapPersona(p: Record<string, unknown>): Persona {
  const medica = (p.medica ?? {}) as Record<string, unknown>;
  return {
    nombre: String(p.nombre ?? ""),
    cedula: String(p.cedula ?? ""),
    fecha_nacimiento: String(p.fecha_nacimiento ?? ""),
    relacion: String(p.relacion ?? ""),
    tiene_discapacidad: Boolean(p.tiene_discapacidad),
    esta_herido: Boolean(p.esta_herido),
    severidad_lesion: String(p.severidad_lesion ?? ""),
    recibio_atencion: Boolean(p.recibio_atencion),
    tiene_condicion_cronica: Boolean(p.tiene_condicion_cronica),
    medica: {
      condiciones: Array.isArray(medica.condiciones)
        ? (medica.condiciones as string[])
        : [],
      requiere_medicacion: Boolean(medica.requiere_medicacion),
      medicamentos: String(medica.medicamentos ?? ""),
      dias_medicacion: String(medica.dias_medicacion ?? ""),
      requiere_equipo: Boolean(medica.requiere_equipo),
      tipo_equipo: Array.isArray(medica.tipo_equipo)
        ? (medica.tipo_equipo as string[])
        : [],
      estado_equipo: String(medica.estado_equipo ?? ""),
      recibe_tratamiento: Boolean(medica.recibe_tratamiento),
      lugar_tratamiento: String(medica.lugar_tratamiento ?? ""),
    },
  };
}

export function ActualizarForm() {
  const [fase, setFase] = useState<Fase>("buscar");
  const [buscando, setBuscando] = useState(false);
  const [buscarError, setBuscarError] = useState<string | null>(null);

  const [cedula, setCedula] = useState("");
  const [numeroCaso, setNumeroCaso] = useState("");
  const [estadoCaso, setEstadoCaso] = useState("");

  const methods = useForm<ActualizarData>({
    resolver: zodResolver(actualizarSchema),
    defaultValues: defaultActualizar,
    mode: "onTouched",
  });

  const [enviando, setEnviando] = useState(false);
  const [enviarError, setEnviarError] = useState<string | null>(null);

  async function handleBuscar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBuscando(true);
    setBuscarError(null);
    try {
      const resp = await fetch("/api/actualizar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ cedula: cedula.trim(), numeroCaso: numeroCaso.trim() }),
      });
      const data = (await resp.json()) as {
        caso?: Record<string, unknown>;
        error?: string;
      };
      if (!resp.ok) throw new Error(data.error ?? "Error al buscar");

      const c = data.caso!;
      setEstadoCaso(String(c.estado_caso ?? ""));

      const personas = Array.isArray(c.personas)
        ? (c.personas as Record<string, unknown>[]).map(mapPersona)
        : [];

      methods.reset({
        telefono: String(c.telefono ?? ""),
        telefono2: String(c.telefono2 ?? ""),
        situacion: {
          atrapado_escombros: Boolean(c.atrapado_escombros),
          donde_esta: String(c.donde_esta ?? ""),
          nombre_refugio: String(c.nombre_refugio ?? ""),
          condicion_vivienda: String(c.condicion_vivienda ?? ""),
          pct_dano: typeof c.pct_dano === "number" ? c.pct_dano : undefined,
          dias_comida: String(c.dias_comida ?? ""),
          tiene_ropa: Boolean(c.tiene_ropa),
          tiene_agua: Boolean(c.tiene_agua),
          tiene_electricidad: Boolean(c.tiene_electricidad),
          necesidades: Array.isArray(c.necesidades) ? (c.necesidades as string[]) : [],
          notas: String(c.notas ?? ""),
        },
        grupo: { personas },
      });
      setFase("editar");
    } catch (err) {
      setBuscarError(err instanceof Error ? err.message : "Error al buscar");
    } finally {
      setBuscando(false);
    }
  }

  async function handleActualizar(data: ActualizarData) {
    setEnviando(true);
    setEnviarError(null);
    try {
      const updates = {
        telefono: data.telefono || null,
        telefono2: data.telefono2 || null,
        atrapado_escombros: data.situacion.atrapado_escombros,
        donde_esta: data.situacion.donde_esta,
        nombre_refugio: data.situacion.nombre_refugio || null,
        condicion_vivienda: data.situacion.condicion_vivienda,
        pct_dano: data.situacion.pct_dano ?? null,
        dias_comida: data.situacion.dias_comida,
        tiene_ropa: data.situacion.tiene_ropa,
        tiene_agua: data.situacion.tiene_agua,
        tiene_electricidad: data.situacion.tiene_electricidad,
        necesidades: data.situacion.necesidades,
        notas: data.situacion.notas || null,
        personas: data.grupo.personas,
      };
      const resp = await fetch("/api/actualizar", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ cedula: cedula.trim(), numeroCaso: numeroCaso.trim(), updates }),
      });
      const result = (await resp.json()) as { ok?: boolean; error?: string };
      if (!resp.ok) throw new Error(result.error ?? "Error al actualizar");
      setFase("confirmado");
    } catch (err) {
      setEnviarError(err instanceof Error ? err.message : "Error al actualizar");
    } finally {
      setEnviando(false);
    }
  }

  if (fase === "confirmado") {
    return (
      <div className="space-y-5 text-center">
        <div className="text-5xl" aria-hidden="true">✅</div>
        <h2 className="text-2xl font-bold text-slate-900">¡Reporte actualizado!</h2>
        <p className="mx-auto max-w-md text-slate-600">
          Los coordinadores verán los cambios al revisar tu caso.
        </p>
        <div className="mx-auto max-w-sm rounded-xl border-2 border-brand-200 bg-brand-50 p-4">
          <p className="text-sm text-slate-600">Número de caso</p>
          <p className="text-2xl font-bold tracking-wide text-brand-800">{numeroCaso}</p>
        </div>
        <div className="flex justify-center pt-2">
          <Link
            href="/"
            className="min-h-11 rounded-lg border border-slate-300 px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Volver al inicio
          </Link>
        </div>
      </div>
    );
  }

  if (fase === "editar") {
    return (
      <FormProvider {...methods}>
        <form
          onSubmit={methods.handleSubmit(handleActualizar)}
          className="space-y-6"
          noValidate
        >
          <div className="rounded-xl border border-brand-200 bg-brand-50 p-4 text-sm">
            <p className="font-semibold text-brand-900">Caso {numeroCaso}</p>
            <p className="mt-0.5 text-brand-700">
              Estado: {ESTADO_LABELS[estadoCaso] ?? estadoCaso}
            </p>
          </div>

          <p className="text-sm text-slate-600">
            Actualiza solo lo que haya cambiado. Nombre, cédula y fecha de nacimiento no pueden modificarse.
          </p>

          <fieldset className="space-y-4">
            <legend className="text-base font-bold text-slate-900">Contacto</legend>
            <TextField name="telefono" label="Teléfono principal" type="tel" />
            <TextField name="telefono2" label="Teléfono alternativo" type="tel" />
          </fieldset>

          <div>
            <h3 className="mb-4 text-base font-bold text-slate-900">Situación actual</h3>
            <PasoSituacion />
          </div>

          <div>
            <h3 className="mb-4 text-base font-bold text-slate-900">Grupo familiar</h3>
            <p className="mb-4 text-sm text-slate-600">
              Agrega, edita o elimina personas del grupo. Los datos anteriores ya están cargados.
            </p>
            <PasoGrupo />
          </div>

          {enviarError && (
            <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm font-medium text-critica">
              {enviarError}
            </p>
          )}

          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => { setFase("buscar"); setEnviarError(null); }}
              className="min-h-11 rounded-lg border border-slate-300 px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Atrás
            </button>
            <button
              type="submit"
              disabled={enviando}
              className="min-h-11 rounded-lg bg-brand-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
            >
              {enviando ? "Guardando…" : "Guardar cambios"}
            </button>
          </div>
        </form>
      </FormProvider>
    );
  }

  // Fase "buscar"
  return (
    <form onSubmit={handleBuscar} className="space-y-5" noValidate>
      <div className="space-y-1.5">
        <label htmlFor="cedula" className="block text-sm font-medium text-slate-800">
          Cédula <span className="text-critica" aria-hidden="true">*</span>
        </label>
        <input
          id="cedula"
          type="text"
          value={cedula}
          onChange={(e) => setCedula(e.target.value)}
          required
          placeholder="V12345678"
          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-base text-slate-900 placeholder:text-slate-400 min-h-11 focus:border-brand-500"
        />
      </div>

      <div className="space-y-1.5">
        <label htmlFor="numero_caso" className="block text-sm font-medium text-slate-800">
          Número de caso <span className="text-critica" aria-hidden="true">*</span>
        </label>
        <input
          id="numero_caso"
          type="text"
          value={numeroCaso}
          onChange={(e) => setNumeroCaso(e.target.value)}
          required
          placeholder="VEN-2026-XXXXXXXX"
          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-base text-slate-900 placeholder:text-slate-400 min-h-11 focus:border-brand-500"
        />
        <p className="text-xs text-slate-500">
          Está en la pantalla de confirmación que viste al enviar tu reporte.
        </p>
      </div>

      {buscarError && (
        <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm font-medium text-critica">
          {buscarError}
        </p>
      )}

      <button
        type="submit"
        disabled={buscando || !cedula.trim() || !numeroCaso.trim()}
        className="w-full min-h-11 rounded-lg bg-brand-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
      >
        {buscando ? "Buscando…" : "Buscar mi caso"}
      </button>
    </form>
  );
}
