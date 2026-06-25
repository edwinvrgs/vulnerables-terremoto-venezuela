"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import {
  CONDICION_VIVIENDA,
  DIAS_RESTANTES,
  DONDE_ESTA,
  NECESIDADES,
} from "@/lib/constants";
import { inputClass } from "@/components/form/fields";

type CasoData = {
  numero_caso: string;
  estado_caso: string;
  telefono: string | null;
  telefono2: string | null;
  donde_esta: string | null;
  nombre_refugio: string | null;
  condicion_vivienda: string | null;
  pct_dano: number | null;
  dias_comida: string | null;
  tiene_ropa: boolean | null;
  tiene_agua: boolean | null;
  tiene_electricidad: boolean | null;
  necesidades: string[];
  notas: string | null;
  esta_herido: boolean | null;
  severidad_lesion: string | null;
  recibio_atencion: boolean | null;
};

type Fase = "buscar" | "editar" | "confirmado";

const ESTADO_LABELS: Record<string, string> = {
  pendiente: "Pendiente de revisión",
  asignado: "Asignado a coordinador",
  en_camino: "Ayuda en camino",
  atendido: "Atendido",
  cerrado: "Cerrado",
  duplicado: "Duplicado",
};

export function ActualizarForm() {
  const [fase, setFase] = useState<Fase>("buscar");
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [cedula, setCedula] = useState("");
  const [numeroCaso, setNumeroCaso] = useState("");
  const [caso, setCaso] = useState<CasoData | null>(null);

  // Editable fields — initialised from loaded caso
  const [telefono, setTelefono] = useState("");
  const [telefono2, setTelefono2] = useState("");
  const [dondeEsta, setDondeEsta] = useState("");
  const [nombreRefugio, setNombreRefugio] = useState("");
  const [condicionVivienda, setCondicionVivienda] = useState("");
  const [diasComida, setDiasComida] = useState("");
  const [tieneRopa, setTieneRopa] = useState(false);
  const [tieneAgua, setTieneAgua] = useState(false);
  const [tieneElectricidad, setTieneElectricidad] = useState(false);
  const [necesidades, setNecesidades] = useState<string[]>([]);
  const [notas, setNotas] = useState("");

  function toggleNecesidad(value: string) {
    setNecesidades((prev) =>
      prev.includes(value) ? prev.filter((n) => n !== value) : [...prev, value],
    );
  }

  async function handleBuscar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setCargando(true);
    setError(null);
    try {
      const resp = await fetch("/api/actualizar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ cedula: cedula.trim(), numeroCaso: numeroCaso.trim() }),
      });
      const data = (await resp.json()) as { caso?: CasoData; error?: string };
      if (!resp.ok) throw new Error(data.error ?? "Error al buscar");

      const c = data.caso!;
      setCaso(c);
      setTelefono(c.telefono ?? "");
      setTelefono2(c.telefono2 ?? "");
      setDondeEsta(c.donde_esta ?? "");
      setNombreRefugio(c.nombre_refugio ?? "");
      setCondicionVivienda(c.condicion_vivienda ?? "");
      setDiasComida(c.dias_comida ?? "");
      setTieneRopa(c.tiene_ropa ?? false);
      setTieneAgua(c.tiene_agua ?? false);
      setTieneElectricidad(c.tiene_electricidad ?? false);
      setNecesidades(c.necesidades ?? []);
      setNotas(c.notas ?? "");
      setFase("editar");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al buscar");
    } finally {
      setCargando(false);
    }
  }

  async function handleActualizar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setCargando(true);
    setError(null);
    try {
      const updates = {
        telefono: telefono || null,
        telefono2: telefono2 || null,
        donde_esta: dondeEsta || null,
        nombre_refugio: nombreRefugio || null,
        condicion_vivienda: condicionVivienda || null,
        dias_comida: diasComida || null,
        tiene_ropa: tieneRopa,
        tiene_agua: tieneAgua,
        tiene_electricidad: tieneElectricidad,
        necesidades,
        notas: notas || null,
      };
      const resp = await fetch("/api/actualizar", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ cedula: cedula.trim(), numeroCaso: numeroCaso.trim(), updates }),
      });
      const data = (await resp.json()) as { ok?: boolean; error?: string };
      if (!resp.ok) throw new Error(data.error ?? "Error al actualizar");
      setFase("confirmado");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al actualizar");
    } finally {
      setCargando(false);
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
          <p className="text-2xl font-bold tracking-wide text-brand-800">{caso?.numero_caso}</p>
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

  if (fase === "editar" && caso) {
    return (
      <form onSubmit={handleActualizar} className="space-y-6" noValidate>
        <div className="rounded-xl border border-brand-200 bg-brand-50 p-4 text-sm">
          <p className="font-semibold text-brand-900">
            Caso {caso.numero_caso}
          </p>
          <p className="mt-0.5 text-brand-700">
            Estado: {ESTADO_LABELS[caso.estado_caso] ?? caso.estado_caso}
          </p>
        </div>

        <p className="text-sm text-slate-600">
          Actualiza solo lo que haya cambiado. Los campos de identidad (nombre, cédula, fecha de nacimiento) no se pueden modificar.
        </p>

        <fieldset className="space-y-4">
          <legend className="text-base font-bold text-slate-900">Contacto</legend>
          <div className="space-y-1.5">
            <label htmlFor="telefono" className="block text-sm font-medium text-slate-800">Teléfono principal</label>
            <input id="telefono" type="tel" value={telefono} onChange={(e) => setTelefono(e.target.value)} className={inputClass} />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="telefono2" className="block text-sm font-medium text-slate-800">Teléfono alternativo</label>
            <input id="telefono2" type="tel" value={telefono2} onChange={(e) => setTelefono2(e.target.value)} className={inputClass} />
          </div>
        </fieldset>

        <fieldset className="space-y-4">
          <legend className="text-base font-bold text-slate-900">Situación actual</legend>

          <div className="space-y-1.5">
            <label htmlFor="donde_esta" className="block text-sm font-medium text-slate-800">¿Dónde te encuentras?</label>
            <select id="donde_esta" value={dondeEsta} onChange={(e) => setDondeEsta(e.target.value)} className={inputClass}>
              <option value="">Selecciona…</option>
              {DONDE_ESTA.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
          </div>

          {dondeEsta === "refugio" && (
            <div className="space-y-1.5">
              <label htmlFor="nombre_refugio" className="block text-sm font-medium text-slate-800">Nombre o dirección del refugio</label>
              <input id="nombre_refugio" type="text" value={nombreRefugio} onChange={(e) => setNombreRefugio(e.target.value)} className={inputClass} />
            </div>
          )}

          <div className="space-y-1.5">
            <label htmlFor="condicion_vivienda" className="block text-sm font-medium text-slate-800">Condición de la vivienda</label>
            <select id="condicion_vivienda" value={condicionVivienda} onChange={(e) => setCondicionVivienda(e.target.value)} className={inputClass}>
              <option value="">Selecciona…</option>
              {CONDICION_VIVIENDA.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="dias_comida" className="block text-sm font-medium text-slate-800">¿Cuánta comida les queda?</label>
            <select id="dias_comida" value={diasComida} onChange={(e) => setDiasComida(e.target.value)} className={inputClass}>
              <option value="">Selecciona…</option>
              {DIAS_RESTANTES.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
          </div>
        </fieldset>

        <fieldset className="space-y-3">
          <legend className="text-base font-bold text-slate-900">Recursos disponibles</legend>
          {([
            { key: "tieneRopa", label: "Tienen ropa adecuada", value: tieneRopa, set: setTieneRopa },
            { key: "tieneAgua", label: "Tienen agua potable", value: tieneAgua, set: setTieneAgua },
            { key: "tieneElectricidad", label: "Tienen electricidad", value: tieneElectricidad, set: setTieneElectricidad },
          ] as const).map(({ key, label, value, set }) => (
            <label key={key} className="flex cursor-pointer items-center gap-3">
              <input
                type="checkbox"
                checked={value}
                onChange={(e) => set(e.target.checked)}
                className="h-5 w-5 rounded border-slate-300 accent-brand-600"
              />
              <span className="text-sm font-medium text-slate-800">{label}</span>
            </label>
          ))}
        </fieldset>

        <fieldset className="space-y-3">
          <legend className="text-base font-bold text-slate-900">Necesidades urgentes</legend>
          {NECESIDADES.map((o) => (
            <label key={o.value} className="flex cursor-pointer items-center gap-3">
              <input
                type="checkbox"
                checked={necesidades.includes(o.value)}
                onChange={() => toggleNecesidad(o.value)}
                className="h-5 w-5 rounded border-slate-300 accent-brand-600"
              />
              <span className="text-sm font-medium text-slate-800">{o.label}</span>
            </label>
          ))}
        </fieldset>

        <div className="space-y-1.5">
          <label htmlFor="notas" className="block text-sm font-medium text-slate-800">Notas adicionales</label>
          <textarea
            id="notas"
            rows={3}
            value={notas}
            onChange={(e) => setNotas(e.target.value)}
            className={`${inputClass} resize-none`}
            placeholder="Cualquier información adicional relevante…"
          />
        </div>

        {error && (
          <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm font-medium text-critica">
            {error}
          </p>
        )}

        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => { setFase("buscar"); setError(null); }}
            className="min-h-11 rounded-lg border border-slate-300 px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Atrás
          </button>
          <button
            type="submit"
            disabled={cargando}
            className="min-h-11 rounded-lg bg-brand-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
          >
            {cargando ? "Guardando…" : "Guardar cambios"}
          </button>
        </div>
      </form>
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
          placeholder="V-12345678"
          className={inputClass}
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
          className={inputClass}
        />
        <p className="text-xs text-slate-500">
          Está en la pantalla de confirmación que viste cuando enviaste tu reporte.
        </p>
      </div>

      {error && (
        <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm font-medium text-critica">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={cargando || !cedula.trim() || !numeroCaso.trim()}
        className="w-full min-h-11 rounded-lg bg-brand-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
      >
        {cargando ? "Buscando…" : "Buscar mi caso"}
      </button>
    </form>
  );
}
